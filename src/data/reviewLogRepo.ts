import type { Rating, ReviewLogEntry } from '../core/types';
import { fromBool, toBool, type Db } from './db';

type Row = {
  itemId: string;
  exerciseId: string;
  reviewedAt: string;
  rating: number;
  correct: number;
  usedHint: number;
  hadTypo: number;
  durationMs: number;
};

export async function appendReviewLog(db: Db, e: ReviewLogEntry): Promise<void> {
  await db.run(
    `INSERT INTO review_log
       (itemId, exerciseId, reviewedAt, rating, correct, usedHint, hadTypo, durationMs)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      e.itemId,
      e.exerciseId,
      e.reviewedAt,
      e.rating,
      fromBool(e.correct),
      fromBool(e.usedHint),
      fromBool(e.hadTypo),
      e.durationMs,
    ],
  );
}

export async function listReviewLogForItem(db: Db, itemId: string): Promise<ReviewLogEntry[]> {
  const rows = await db.all<Row>(
    `SELECT itemId, exerciseId, reviewedAt, rating, correct, usedHint, hadTypo, durationMs
     FROM review_log WHERE itemId = ? ORDER BY reviewedAt ASC, id ASC`,
    [itemId],
  );
  return rows.map(fromRow);
}

const fromRow = (r: Row): ReviewLogEntry => ({
  ...r,
  rating: r.rating as Rating,
  correct: toBool(r.correct),
  usedHint: toBool(r.usedHint),
  hadTypo: toBool(r.hadTypo),
});

// Words answered wrong since `sinceIso`, each once, most recent mistake
// first (SPEC §5.5 "Son hatalarım"). Lesson answers count too.
export async function listRecentMistakes(db: Db, sinceIso: string): Promise<{ itemId: string; lastWrongAt: string }[]> {
  return db.all<{ itemId: string; lastWrongAt: string }>(
    `SELECT itemId, MAX(reviewedAt) AS lastWrongAt FROM review_log
     WHERE correct = 0 AND reviewedAt >= ?
     GROUP BY itemId ORDER BY lastWrongAt DESC, itemId ASC`,
    [sinceIso],
  );
}

// Every answer since `sinceIso`, oldest first (progress screen, SPEC §8.11).
export async function listReviewLogSince(db: Db, sinceIso: string): Promise<ReviewLogEntry[]> {
  const rows = await db.all<Row>(
    `SELECT itemId, exerciseId, reviewedAt, rating, correct, usedHint, hadTypo, durationMs
     FROM review_log WHERE reviewedAt >= ? ORDER BY reviewedAt ASC, id ASC`,
    [sinceIso],
  );
  return rows.map(fromRow);
}
