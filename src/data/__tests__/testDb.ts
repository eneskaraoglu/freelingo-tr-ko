import initSqlJs from 'sql.js';

import type { Db, SqlValue } from '../db';

// In-memory SQLite for Jest, via sql.js (SQLite compiled to WebAssembly).
// Implements the same Db interface as the expo-sqlite adapter.
export async function createTestDb(): Promise<Db> {
  const SQL = await initSqlJs();
  const db = new SQL.Database();

  const all = async <T>(sql: string, params: SqlValue[] = []): Promise<T[]> => {
    const stmt = db.prepare(sql);
    try {
      stmt.bind(params);
      const rows: T[] = [];
      while (stmt.step()) rows.push(stmt.getAsObject() as T);
      return rows;
    } finally {
      stmt.free();
    }
  };

  return {
    exec: async (sql) => {
      db.exec(sql);
    },
    run: async (sql, params = []) => {
      db.run(sql, params);
      return { changes: db.getRowsModified() };
    },
    all,
    first: async <T>(sql: string, params: SqlValue[] = []) => (await all<T>(sql, params))[0] ?? null,
  };
}
