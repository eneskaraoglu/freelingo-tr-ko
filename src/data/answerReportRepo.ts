import type { AnswerReport } from '../core/types';
import type { Db } from './db';

// "My answer should be accepted" reports (SPEC §6.5). Stored locally only.
export async function addAnswerReport(db: Db, r: AnswerReport): Promise<void> {
  await db.run('INSERT INTO answer_report (exerciseId, answer, reportedAt) VALUES (?, ?, ?)', [
    r.exerciseId,
    r.answer,
    r.reportedAt,
  ]);
}

export async function listAnswerReports(db: Db): Promise<AnswerReport[]> {
  return db.all<AnswerReport>(
    'SELECT exerciseId, answer, reportedAt FROM answer_report ORDER BY reportedAt ASC, id ASC',
  );
}
