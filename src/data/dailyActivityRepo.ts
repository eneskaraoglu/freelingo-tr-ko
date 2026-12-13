import type { DailyActivity } from '../core/types';
import { fromBool, toBool, type Db } from './db';

type Row = Omit<DailyActivity, 'goalMet' | 'freezeUsed'> & { goalMet: number; freezeUsed: number };

const toActivity = (row: Row): DailyActivity => ({
  ...row,
  goalMet: toBool(row.goalMet),
  freezeUsed: toBool(row.freezeUsed),
});

export async function getDailyActivity(db: Db, date: string): Promise<DailyActivity | null> {
  const row = await db.first<Row>('SELECT * FROM daily_activity WHERE date = ?', [date]);
  return row ? toActivity(row) : null;
}

export async function upsertDailyActivity(db: Db, d: DailyActivity): Promise<void> {
  await db.run(
    `INSERT OR REPLACE INTO daily_activity
       (date, xp, lessonsCompleted, reviewsCompleted, goalMet, freezeUsed)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [d.date, d.xp, d.lessonsCompleted, d.reviewsCompleted, fromBool(d.goalMet), fromBool(d.freezeUsed)],
  );
}

export async function listDailyActivity(db: Db): Promise<DailyActivity[]> {
  const rows = await db.all<Row>('SELECT * FROM daily_activity ORDER BY date ASC');
  return rows.map(toActivity);
}
