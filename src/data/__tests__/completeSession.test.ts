/**
 * @jest-environment node
 */
import { answerCurrent, createSession } from '../../core/lesson/session';
import type { DailyActivity, Profile } from '../../core/types';
import { completeSession } from '../completeSession';
import { getDailyActivity, upsertDailyActivity } from '../dailyActivityRepo';
import type { Db } from '../db';
import { getLessonProgress } from '../lessonProgressRepo';
import { getMemory } from '../memoryRepo';
import { migrate } from '../migrations';
import { getProfile, saveProfile } from '../profileRepo';
import { listReviewLogForItem } from '../reviewLogRepo';
import { createTestDb } from './testDb';

// 2026-10-18 12:00 in Istanbul (tests run in Europe/Istanbul).
const NOW = new Date('2026-10-18T09:00:00.000Z');
const NOW_ISO = NOW.toISOString();

const profile: Profile = {
  courseId: 'en-tr',
  createdAt: '2026-10-01T09:00:00.000Z',
  dailyGoal: 1,
  startingPoint: 'new',
  reminderEnabled: false,
  reminderTime: null,
  freezesHeld: 1,
  showStreak: true,
  speechRate: 'normal',
  soundEffects: true,
  reminderAsked: false,
  theme: 'system',
};

async function freshDb(p: Profile = profile): Promise<Db> {
  const db = await createTestDb();
  await migrate(db);
  await saveProfile(db, p);
  return db;
}

// e1 right first try, e2 wrong then right on the repeat.
function playedSession() {
  let s = createSession([
    { id: 'e1', itemIds: ['item.hello'], targetItemIds: ['item.hello'] },
    { id: 'e2', itemIds: ['item.yes'], targetItemIds: ['item.yes'] },
  ]);
  s = answerCurrent(s, { result: 'correct', usedHint: false }, () => undefined);
  s = answerCurrent(s, { result: 'wrong', usedHint: false }, () => undefined);
  s = answerCurrent(s, { result: 'correct', usedHint: false }, () => undefined);
  return s;
}

const lessonInput = (p: Profile = profile) => ({
  kind: 'lesson' as const,
  lessonId: 'en-tr.u01.l01',
  newItemIds: ['item.hello', 'item.yes', 'item.no'],
  session: playedSession(),
  now: NOW,
  profile: p,
});

const day = (date: string, extra: Partial<DailyActivity> = {}): DailyActivity => ({
  date,
  xp: 10,
  lessonsCompleted: 1,
  reviewsCompleted: 0,
  goalMet: true,
  freezeUsed: false,
  ...extra,
});

describe('completeSession – memory and progress (SPEC §3.3, §5.3)', () => {
  it('schedules every rated item, logs the reviews and records the lesson', async () => {
    const db = await freshDb();
    await completeSession(db, lessonInput());

    const hello = await getMemory(db, 'item.hello');
    const yes = await getMemory(db, 'item.yes');
    expect(hello).toMatchObject({ state: 'review', reps: 1, lastReview: NOW_ISO });
    expect(Date.parse(hello!.due)).toBeGreaterThan(Date.parse(yes!.due)); // Good > Again
    expect(await listReviewLogForItem(db, 'item.yes')).toEqual([
      expect.objectContaining({ exerciseId: 'e2', rating: 1, correct: false, reviewedAt: NOW_ISO }),
    ]);
    expect(await getLessonProgress(db, 'en-tr.u01.l01')).toEqual({
      lessonId: 'en-tr.u01.l01',
      firstCompletedAt: NOW_ISO,
      timesCompleted: 1,
      bestAccuracy: 0.5,
    });
    expect(await getMemory(db, 'item.no')).toMatchObject({ state: 'new', reps: 0 });
  });

  it('updates existing memories on a replay instead of starting over', async () => {
    const db = await freshDb();
    await completeSession(db, lessonInput());
    await completeSession(db, { ...lessonInput(), now: new Date('2026-10-25T09:00:00.000Z') });
    expect(await getMemory(db, 'item.hello')).toMatchObject({ reps: 2 });
    expect(await getLessonProgress(db, 'en-tr.u01.l01')).toMatchObject({ timesCompleted: 2 });
  });
});

describe('completeSession – XP, goal and streak (SPEC §7)', () => {
  it('returns the XP breakdown, new words and accuracy', async () => {
    const db = await freshDb();
    const summary = await completeSession(db, lessonInput());
    expect(summary).toMatchObject({
      xp: { base: 10, bonus: 1, isReplay: false, total: 11 },
      accuracy: 0.5,
      newWords: 3,
    });
  });

  it('gives half XP for a replay and no new words', async () => {
    const db = await freshDb();
    await completeSession(db, lessonInput());
    const replay = await completeSession(db, lessonInput());
    expect(replay.xp).toEqual({ base: 10, bonus: 1, isReplay: true, total: 5 });
    expect(replay.newWords).toBe(0);
  });

  it("adds to today's activity and marks the goal met", async () => {
    const db = await freshDb({ ...profile, dailyGoal: 2 });
    const first = await completeSession(db, lessonInput({ ...profile, dailyGoal: 2 }));
    expect(first).toMatchObject({ sessionsToday: 1, dailyGoal: 2, goalMet: false, goalJustMet: false });
    const second = await completeSession(db, lessonInput({ ...profile, dailyGoal: 2 }));
    expect(second).toMatchObject({ sessionsToday: 2, goalMet: true, goalJustMet: true });

    expect(await getDailyActivity(db, '2026-10-18')).toEqual({
      date: '2026-10-18',
      xp: 16, // 11 + 5 (replay)
      lessonsCompleted: 2,
      reviewsCompleted: 0,
      goalMet: true,
      freezeUsed: false,
    });
  });

  it('counts a review session as a session and as a review', async () => {
    const db = await freshDb();
    const summary = await completeSession(db, {
      kind: 'review',
      newItemIds: [],
      session: playedSession(),
      now: NOW,
      profile,
    });
    expect(summary.xp.isReplay).toBe(false);
    expect(await getDailyActivity(db, '2026-10-18')).toMatchObject({ lessonsCompleted: 0, reviewsCompleted: 1 });
  });

  it('extends the streak and reports it before and after', async () => {
    const db = await freshDb();
    await upsertDailyActivity(db, day('2026-10-16'));
    await upsertDailyActivity(db, day('2026-10-17'));
    const summary = await completeSession(db, lessonInput());
    expect(summary).toMatchObject({ streakBefore: 2, streak: 3, totalDays: 3 });
    expect(summary.milestones).toEqual([{ kind: 'streak', value: 3 }]);
  });

  it('earns a free freeze at a 7-day streak (max 2) and saves it', async () => {
    const db = await freshDb();
    for (let d = 12; d <= 17; d++) await upsertDailyActivity(db, day(`2026-10-${d}`));
    const summary = await completeSession(db, lessonInput());
    expect(summary).toMatchObject({ streak: 7, freezeEarned: true, freezesHeld: 2 });
    expect((await getProfile(db))!.freezesHeld).toBe(2);
  });

  it('files activity under the latest recorded date if the clock went backwards', async () => {
    const db = await freshDb();
    await upsertDailyActivity(db, day('2026-10-19', { xp: 3 }));
    await completeSession(db, lessonInput());
    expect(await getDailyActivity(db, '2026-10-18')).toBeNull();
    expect(await getDailyActivity(db, '2026-10-19')).toMatchObject({ xp: 14, lessonsCompleted: 2 });
  });
});

describe('completeSession – practice sessions (SPEC §5.5, Phase 12)', () => {
  it('counts a practice session like a review session and rates its words', async () => {
    const db = await freshDb();
    const summary = await completeSession(db, { ...lessonInput(), kind: 'practice', lessonId: undefined, newItemIds: [] });
    expect(summary.sessionsToday).toBe(1);
    expect((await getDailyActivity(db, '2026-10-18'))?.reviewsCompleted).toBe(1);
    expect(await getLessonProgress(db, 'en-tr.u01.l01')).toBeNull();
    expect(await getMemory(db, 'item.hello')).not.toBeNull();
  });
});
