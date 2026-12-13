import { withTransaction, type Db } from './db';

const LEARNER_TABLES = ['profile', 'item_memory', 'review_log', 'lesson_progress', 'daily_activity', 'answer_report'];

// "Reset progress" in Settings (SPEC §8.8): deletes everything the learner
// did. The schema and `meta` stay, so the app starts again at onboarding.
export async function resetProgress(db: Db): Promise<void> {
  await withTransaction(db, async () => {
    for (const table of LEARNER_TABLES) await db.exec(`DELETE FROM ${table};`);
  });
}
