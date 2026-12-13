/**
 * @jest-environment node
 */
import type { Profile } from '../../core/types';
import { getDailyActivity, upsertDailyActivity } from '../dailyActivityRepo';
import { migrate } from '../migrations';
import { openDay } from '../openDay';
import { getProfile, saveProfile } from '../profileRepo';
import { createTestDb } from './testDb';

const NOW = new Date('2026-10-18T09:00:00.000Z');
const profile: Profile = {
  courseId: 'en-tr',
  createdAt: '2026-10-01T09:00:00.000Z',
  dailyGoal: 1,
  startingPoint: 'new',
  reminderEnabled: false,
  reminderTime: null,
  freezesHeld: 2,
  showStreak: true,
  speechRate: 'normal',
  soundEffects: true,
  reminderAsked: false,
  theme: 'system',
};
const learned = (date: string) => ({ date, xp: 10, lessonsCompleted: 1, reviewsCompleted: 0, goalMet: true, freezeUsed: false });

async function setup(p: Profile = profile) {
  const db = await createTestDb();
  await migrate(db);
  await saveProfile(db, p);
  return db;
}

describe('openDay (SPEC §7.5)', () => {
  it('uses freezes for missed days and saves the rest', async () => {
    const db = await setup();
    await upsertDailyActivity(db, learned('2026-10-16'));

    const result = await openDay(db, profile, NOW);

    expect(result.freezesUsed).toBe(1);
    expect(result.profile.freezesHeld).toBe(1);
    expect((await getProfile(db))!.freezesHeld).toBe(1);
    expect(await getDailyActivity(db, '2026-10-17')).toMatchObject({ freezeUsed: true, xp: 0, lessonsCompleted: 0 });
  });

  it('is safe to run again on the same day', async () => {
    const db = await setup();
    await upsertDailyActivity(db, learned('2026-10-16'));
    const first = await openDay(db, profile, NOW);
    const second = await openDay(db, first.profile, NOW);
    expect(second.freezesUsed).toBe(0);
    expect(second.profile.freezesHeld).toBe(1);
  });

  it('uses nothing when not enough freezes are held', async () => {
    const db = await setup({ ...profile, freezesHeld: 1 });
    await upsertDailyActivity(db, learned('2026-10-15'));
    const result = await openDay(db, { ...profile, freezesHeld: 1 }, NOW);
    expect(result).toMatchObject({ freezesUsed: 0, profile: { freezesHeld: 1 } });
    expect(await getDailyActivity(db, '2026-10-16')).toBeNull();
  });
});
