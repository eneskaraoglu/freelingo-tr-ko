import type { LessonProgress } from '../core/types';
import type { Db } from './db';

export async function getLessonProgress(db: Db, lessonId: string): Promise<LessonProgress | null> {
  return db.first<LessonProgress>('SELECT * FROM lesson_progress WHERE lessonId = ?', [lessonId]);
}

export async function listLessonProgress(db: Db): Promise<LessonProgress[]> {
  return db.all<LessonProgress>('SELECT * FROM lesson_progress ORDER BY firstCompletedAt ASC');
}

// First completion inserts the row; replays count up and keep the best
// accuracy and the first completion time (SPEC §3.2).
export async function recordLessonCompletion(
  db: Db,
  lessonId: string,
  accuracy: number,
  completedAt: string,
): Promise<void> {
  await db.run(
    `INSERT INTO lesson_progress (lessonId, firstCompletedAt, timesCompleted, bestAccuracy)
     VALUES (?, ?, 1, ?)
     ON CONFLICT (lessonId) DO UPDATE SET
       timesCompleted = timesCompleted + 1,
       bestAccuracy = MAX(bestAccuracy, excluded.bestAccuracy)`,
    [lessonId, completedAt, accuracy],
  );
}
