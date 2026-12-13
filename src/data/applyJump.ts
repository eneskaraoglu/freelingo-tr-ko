import { jumpPassed } from '../core/jump';
import { withTransaction, type Db } from './db';
import { recordLessonCompletion } from './lessonProgressRepo';

// Jump ahead (SPEC §4.3): after the test, a pass marks every skipped lesson
// completed (all or nothing). Returns whether the test was passed.
export async function applyJump(db: Db, skippedLessonIds: readonly string[], accuracy: number, completedAt: string): Promise<boolean> {
  if (!jumpPassed(accuracy)) return false;
  await withTransaction(db, async () => {
    for (const id of skippedLessonIds) await recordLessonCompletion(db, id, accuracy, completedAt);
  });
  return true;
}
