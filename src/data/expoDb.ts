import * as SQLite from 'expo-sqlite';

import { langPair } from '../config/langPair';
import type { Db } from './db';
import { migrate } from './migrations';

// One file per language pair (langpair.json), so pair apps never share one.
export const DATABASE_NAME = langPair.dbName;

// Device adapter for the Db interface. Not covered by Jest (expo-sqlite
// needs a native runtime); the repositories it serves are tested with sql.js.
export function wrapExpoDb(db: SQLite.SQLiteDatabase): Db {
  return {
    exec: (sql) => db.execAsync(sql),
    run: async (sql, params = []) => {
      const result = await db.runAsync(sql, params);
      return { changes: result.changes };
    },
    all: (sql, params = []) => db.getAllAsync(sql, params),
    first: (sql, params = []) => db.getFirstAsync(sql, params),
  };
}

let opened: Promise<Db> | null = null;

// Opens the app database once and brings its schema up to date.
export function openAppDb(): Promise<Db> {
  opened ??= (async () => {
    const db = wrapExpoDb(await SQLite.openDatabaseAsync(DATABASE_NAME));
    // Rollback journal, not WAL: every committed write is in the main file,
    // so Android Auto Backup (allowBackup, on by default) never copies a
    // database whose latest changes still sit in a separate -wal file.
    await db.exec('PRAGMA journal_mode = DELETE;');
    await migrate(db);
    return db;
  })();
  return opened;
}
