/**
 * @jest-environment node
 */
import type { DailyActivity, ItemMemory, Profile, ReviewLogEntry } from '../../core/types';
import { addAnswerReport, listAnswerReports } from '../answerReportRepo';
import type { Db } from '../db';
import { getDailyActivity, listDailyActivity, upsertDailyActivity } from '../dailyActivityRepo';
import { getLessonProgress, listLessonProgress, recordLessonCompletion } from '../lessonProgressRepo';
import { getMemory, listDue, listMemories, upsertMemory } from '../memoryRepo';
import { migrate } from '../migrations';
import { getProfile, saveProfile } from '../profileRepo';
import { appendReviewLog, listRecentMistakes, listReviewLogForItem, listReviewLogSince } from '../reviewLogRepo';
import { createTestDb } from './testDb';

async function freshDb(): Promise<Db> {
  const db = await createTestDb();
  await migrate(db);
  return db;
}

const profile: Profile = {
  courseId: 'en-tr',
  createdAt: '2026-10-18T09:00:00.000Z',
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

const memory = (itemId: string, due: string, extra: Partial<ItemMemory> = {}): ItemMemory => ({
  itemId,
  state: 'review',
  difficulty: 5,
  stability: 3.2,
  due,
  lastReview: '2026-10-15T09:00:00.000Z',
  reps: 2,
  lapses: 0,
  ...extra,
});

describe('profileRepo', () => {
  it('returns null before onboarding', async () => {
    const db = await freshDb();
    expect(await getProfile(db)).toBeNull();
  });

  it('saves and reads back the profile, including booleans and null', async () => {
    const db = await freshDb();
    await saveProfile(db, profile);
    expect(await getProfile(db)).toEqual(profile);
  });

  it.each(['system', 'light', 'dark'] as const)('saves and reads back theme %s', async (theme) => {
    const db = await freshDb();
    await saveProfile(db, { ...profile, theme });
    expect((await getProfile(db))!.theme).toBe(theme);
  });

  it('keeps a single profile row when saved again', async () => {
    const db = await freshDb();
    await saveProfile(db, profile);
    await saveProfile(db, { ...profile, dailyGoal: 3, reminderEnabled: true, reminderTime: '19:00' });

    expect(await getProfile(db)).toEqual({ ...profile, dailyGoal: 3, reminderEnabled: true, reminderTime: '19:00' });
    expect(await db.all('SELECT * FROM profile')).toHaveLength(1);
  });

  it.each([
    ['dailyGoal 0', { dailyGoal: 0 }],
    ['dailyGoal 4', { dailyGoal: 4 }],
    ['freezesHeld 3', { freezesHeld: 3 }],
    ['freezesHeld -1', { freezesHeld: -1 }],
    ['startingPoint other', { startingPoint: 'expert' }],
    ['theme other', { theme: 'blue' }],
  ])('rejects %s', async (_label, bad) => {
    const db = await freshDb();
    await expect(saveProfile(db, { ...profile, ...bad } as Profile)).rejects.toThrow();
  });
});

describe('memoryRepo', () => {
  it('upserts and reads one item memory', async () => {
    const db = await freshDb();
    const m = memory('item.hello', '2026-10-20T09:00:00.000Z');
    await upsertMemory(db, m);
    await upsertMemory(db, { ...m, reps: 3, stability: 8.5 });

    expect(await getMemory(db, 'item.hello')).toEqual({ ...m, reps: 3, stability: 8.5 });
    expect(await getMemory(db, 'item.missing')).toBeNull();
  });

  it('lists items due at or before a time, oldest due first, with a limit', async () => {
    const db = await freshDb();
    await upsertMemory(db, memory('item.c', '2026-10-19T08:00:00.000Z'));
    await upsertMemory(db, memory('item.a', '2026-10-17T08:00:00.000Z'));
    await upsertMemory(db, memory('item.b', '2026-10-18T20:59:59.000Z'));
    await upsertMemory(db, memory('item.d', '2026-10-18T21:00:01.000Z'));

    const due = await listDue(db, '2026-10-18T21:00:00.000Z', 10);
    expect(due.map((m) => m.itemId)).toEqual(['item.a', 'item.b']);

    const limited = await listDue(db, '2026-10-30T00:00:00.000Z', 3);
    expect(limited.map((m) => m.itemId)).toEqual(['item.a', 'item.b', 'item.d']);
  });

  it('lists all memories', async () => {
    const db = await freshDb();
    await upsertMemory(db, memory('item.a', '2026-10-17T08:00:00.000Z'));
    await upsertMemory(db, memory('item.b', '2026-10-17T08:00:00.000Z', { state: 'new', lastReview: null }));
    expect((await listMemories(db)).map((m) => m.itemId).sort()).toEqual(['item.a', 'item.b']);
  });
});

describe('reviewLogRepo', () => {
  it('appends entries and lists them per item in time order', async () => {
    const db = await freshDb();
    const entry: ReviewLogEntry = {
      itemId: 'item.hello',
      exerciseId: 'en-tr.u01.l01.e01',
      reviewedAt: '2026-10-18T09:05:00.000Z',
      rating: 3,
      correct: true,
      usedHint: false,
      hadTypo: false,
      durationMs: 4200,
    };
    await appendReviewLog(db, { ...entry, reviewedAt: '2026-10-18T09:10:00.000Z', rating: 1, correct: false });
    await appendReviewLog(db, entry);
    await appendReviewLog(db, { ...entry, itemId: 'item.other' });

    const log = await listReviewLogForItem(db, 'item.hello');
    expect(log).toEqual([entry, { ...entry, reviewedAt: '2026-10-18T09:10:00.000Z', rating: 1, correct: false }]);
  });
});

describe('lessonProgressRepo', () => {
  it('records the first completion', async () => {
    const db = await freshDb();
    await recordLessonCompletion(db, 'en-tr.u01.l01', 0.8, '2026-10-18T09:15:00.000Z');

    expect(await getLessonProgress(db, 'en-tr.u01.l01')).toEqual({
      lessonId: 'en-tr.u01.l01',
      firstCompletedAt: '2026-10-18T09:15:00.000Z',
      timesCompleted: 1,
      bestAccuracy: 0.8,
    });
  });

  it('counts replays, keeps the first date and the best accuracy', async () => {
    const db = await freshDb();
    await recordLessonCompletion(db, 'en-tr.u01.l01', 0.8, '2026-10-18T09:15:00.000Z');
    await recordLessonCompletion(db, 'en-tr.u01.l01', 0.6, '2026-10-19T09:15:00.000Z');
    await recordLessonCompletion(db, 'en-tr.u01.l01', 0.95, '2026-10-20T09:15:00.000Z');

    expect(await getLessonProgress(db, 'en-tr.u01.l01')).toEqual({
      lessonId: 'en-tr.u01.l01',
      firstCompletedAt: '2026-10-18T09:15:00.000Z',
      timesCompleted: 3,
      bestAccuracy: 0.95,
    });
    expect(await listLessonProgress(db)).toHaveLength(1);
  });

  it('returns null for a lesson never completed', async () => {
    const db = await freshDb();
    expect(await getLessonProgress(db, 'en-tr.u09.l01')).toBeNull();
  });
});

describe('dailyActivityRepo', () => {
  const day: DailyActivity = {
    date: '2026-10-18',
    xp: 15,
    lessonsCompleted: 1,
    reviewsCompleted: 0,
    goalMet: true,
    freezeUsed: false,
  };

  it('upserts a day and reads it back', async () => {
    const db = await freshDb();
    await upsertDailyActivity(db, day);
    await upsertDailyActivity(db, { ...day, xp: 27, reviewsCompleted: 1 });

    expect(await getDailyActivity(db, '2026-10-18')).toEqual({ ...day, xp: 27, reviewsCompleted: 1 });
    expect(await getDailyActivity(db, '2026-10-17')).toBeNull();
  });

  it('lists days in date order', async () => {
    const db = await freshDb();
    await upsertDailyActivity(db, { ...day, date: '2026-10-18' });
    await upsertDailyActivity(db, { ...day, date: '2026-10-16', freezeUsed: true, xp: 0, lessonsCompleted: 0, goalMet: false });
    await upsertDailyActivity(db, { ...day, date: '2026-10-17' });

    expect((await listDailyActivity(db)).map((d) => d.date)).toEqual(['2026-10-16', '2026-10-17', '2026-10-18']);
  });

  it('rejects a date that is not YYYY-MM-DD', async () => {
    const db = await freshDb();
    await expect(upsertDailyActivity(db, { ...day, date: '18.10.2026' })).rejects.toThrow();
  });
});

describe('answerReportRepo', () => {
  it('adds reports and lists them oldest first', async () => {
    const db = await freshDb();
    await addAnswerReport(db, { exerciseId: 'e2', answer: "I'm Ali", reportedAt: '2026-10-18T10:00:00.000Z' });
    await addAnswerReport(db, { exerciseId: 'e1', answer: 'Hi', reportedAt: '2026-10-18T09:00:00.000Z' });

    expect(await listAnswerReports(db)).toEqual([
      { exerciseId: 'e1', answer: 'Hi', reportedAt: '2026-10-18T09:00:00.000Z' },
      { exerciseId: 'e2', answer: "I'm Ali", reportedAt: '2026-10-18T10:00:00.000Z' },
    ]);
  });
});

describe('listRecentMistakes (SPEC §5.5 "Son hatalarım")', () => {
  const log = (itemId: string, reviewedAt: string, correct: boolean): ReviewLogEntry => ({
    itemId,
    exerciseId: 'e',
    reviewedAt,
    rating: correct ? 3 : 1,
    correct,
    usedHint: false,
    hadTypo: false,
    durationMs: 0,
  });

  it('returns each word answered wrong since the date once, most recent first', async () => {
    const db = await freshDb();
    await appendReviewLog(db, log('item.a', '2026-10-10T08:00:00.000Z', false));
    await appendReviewLog(db, log('item.b', '2026-10-15T08:00:00.000Z', false));
    await appendReviewLog(db, log('item.a', '2026-10-17T08:00:00.000Z', false));
    await appendReviewLog(db, log('item.c', '2026-10-18T08:00:00.000Z', true)); // right: not a mistake
    await appendReviewLog(db, log('item.d', '2026-10-01T08:00:00.000Z', false)); // too old
    expect(await listRecentMistakes(db, '2026-10-04T00:00:00.000Z')).toEqual([
      { itemId: 'item.a', lastWrongAt: '2026-10-17T08:00:00.000Z' },
      { itemId: 'item.b', lastWrongAt: '2026-10-15T08:00:00.000Z' },
    ]);
  });
});

describe('listReviewLogSince', () => {
  it('returns every answer since the date, oldest first', async () => {
    const db = await freshDb();
    const e = (itemId: string, reviewedAt: string): ReviewLogEntry => ({
      itemId,
      exerciseId: 'e',
      reviewedAt,
      rating: 3,
      correct: true,
      usedHint: false,
      hadTypo: false,
      durationMs: 0,
    });
    await appendReviewLog(db, e('item.b', '2026-10-15T08:00:00.000Z'));
    await appendReviewLog(db, e('item.a', '2026-10-10T08:00:00.000Z'));
    await appendReviewLog(db, e('item.c', '2026-09-01T08:00:00.000Z'));
    expect((await listReviewLogSince(db, '2026-10-01T00:00:00.000Z')).map((r) => r.itemId)).toEqual(['item.a', 'item.b']);
  });
});
