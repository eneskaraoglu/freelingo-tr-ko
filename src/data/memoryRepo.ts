import type { ItemMemory, MemoryState } from '../core/types';
import type { Db } from './db';

type Row = Omit<ItemMemory, 'state'> & { state: string };

const toMemory = (row: Row): ItemMemory => ({ ...row, state: row.state as MemoryState });

export async function getMemory(db: Db, itemId: string): Promise<ItemMemory | null> {
  const row = await db.first<Row>('SELECT * FROM item_memory WHERE itemId = ?', [itemId]);
  return row ? toMemory(row) : null;
}

export async function upsertMemory(db: Db, m: ItemMemory): Promise<void> {
  await db.run(
    `INSERT OR REPLACE INTO item_memory
       (itemId, state, difficulty, stability, due, lastReview, reps, lapses)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [m.itemId, m.state, m.difficulty, m.stability, m.due, m.lastReview, m.reps, m.lapses],
  );
}

// Items due at or before `beforeIso`, earliest due first. Ordering by
// retrievability (SPEC §5.5) is done in src/core on top of this list.
export async function listDue(db: Db, beforeIso: string, limit: number): Promise<ItemMemory[]> {
  const rows = await db.all<Row>(
    'SELECT * FROM item_memory WHERE due <= ? ORDER BY due ASC, itemId ASC LIMIT ?',
    [beforeIso, limit],
  );
  return rows.map(toMemory);
}

export async function listMemories(db: Db): Promise<ItemMemory[]> {
  const rows = await db.all<Row>('SELECT * FROM item_memory');
  return rows.map(toMemory);
}
