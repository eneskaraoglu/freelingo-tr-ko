/**
 * @jest-environment node
 */
import { createInitialProfile } from '../../core/profile';
import { addAnswerReport, listAnswerReports } from '../answerReportRepo';
import { listDailyActivity, upsertDailyActivity } from '../dailyActivityRepo';
import { listLessonProgress, recordLessonCompletion } from '../lessonProgressRepo';
import { listMemories, upsertMemory } from '../memoryRepo';
import { migrate, SCHEMA_VERSION } from '../migrations';
import { getProfile, saveProfile } from '../profileRepo';
import { appendReviewLog, listReviewLogForItem } from '../reviewLogRepo';
import { resetProgress } from '../resetProgress';
import { createTestDb } from './testDb';

describe('resetProgress (SPEC §8.8)', () => {
  it('removes all learner data, including the profile, but keeps the schema', async () => {
    const db = await createTestDb();
    await migrate(db);
    const now = '2026-10-18T09:00:00.000Z';
    await saveProfile(db, createInitialProfile({ courseId: 'en-tr', now, dailyGoal: 1, startingPoint: 'new' }));
    await upsertMemory(db, { itemId: 'item.a', state: 'review', difficulty: 5, stability: 2, due: now, lastReview: now, reps: 1, lapses: 0 });
    await appendReviewLog(db, { itemId: 'item.a', exerciseId: 'e', reviewedAt: now, rating: 3, correct: true, usedHint: false, hadTypo: false, durationMs: 0 });
    await recordLessonCompletion(db, 'l1', 1, now);
    await upsertDailyActivity(db, { date: '2026-10-18', xp: 10, lessonsCompleted: 1, reviewsCompleted: 0, goalMet: true, freezeUsed: false });
    await addAnswerReport(db, { exerciseId: 'e', answer: 'x', reportedAt: now });

    await resetProgress(db);

    expect(await getProfile(db)).toBeNull();
    expect(await listMemories(db)).toEqual([]);
    expect(await listReviewLogForItem(db, 'item.a')).toEqual([]);
    expect(await listLessonProgress(db)).toEqual([]);
    expect(await listDailyActivity(db)).toEqual([]);
    expect(await listAnswerReports(db)).toEqual([]);
    const version = await db.first<{ value: string }>("SELECT value FROM meta WHERE key = 'schemaVersion'");
    expect(Number(version?.value)).toBe(SCHEMA_VERSION);
  });
});
