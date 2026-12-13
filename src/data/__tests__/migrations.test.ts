/**
 * @jest-environment node
 */
import { migrate, SCHEMA_VERSION } from '../migrations';
import { createTestDb } from './testDb';

const TABLES = [
  'answer_report',
  'daily_activity',
  'item_memory',
  'lesson_progress',
  'meta',
  'profile',
  'review_log',
];

describe('migrate', () => {
  it('creates every learner-state table from SPEC §3.2', async () => {
    const db = await createTestDb();
    await migrate(db);

    const rows = await db.all<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
    );
    expect(rows.map((r) => r.name)).toEqual(TABLES);
  });

  it('stores the schema version in meta', async () => {
    const db = await createTestDb();
    await migrate(db);

    const row = await db.first<{ value: string }>("SELECT value FROM meta WHERE key = 'schemaVersion'");
    expect(Number(row?.value)).toBe(SCHEMA_VERSION);
  });

  it('upgrades a version 1 database and keeps the profile (v2 adds startingPoint)', async () => {
    const db = await createTestDb();
    await migrate(db, { to: 1 });
    await db.run(
      `INSERT INTO profile (id, courseId, createdAt, dailyGoal, reminderEnabled, reminderTime,
         freezesHeld, showStreak, speechRate, soundEffects)
       VALUES (1, 'en-tr', '2026-10-18T09:00:00.000Z', 2, 0, NULL, 1, 1, 'normal', 1)`,
    );

    await migrate(db);

    const row = await db.first<{ dailyGoal: number; startingPoint: string }>('SELECT * FROM profile');
    expect(row).toMatchObject({ dailyGoal: 2, startingPoint: 'new' });
    const version = await db.first<{ value: string }>("SELECT value FROM meta WHERE key = 'schemaVersion'");
    expect(Number(version?.value)).toBe(SCHEMA_VERSION);
  });

  it('upgrades a version 2 database: v3 adds reminderAsked, off by default', async () => {
    const db = await createTestDb();
    await migrate(db, { to: 2 });
    await db.run(
      `INSERT INTO profile (id, courseId, createdAt, dailyGoal, startingPoint, reminderEnabled, reminderTime,
         freezesHeld, showStreak, speechRate, soundEffects)
       VALUES (1, 'en-tr', '2026-10-18T09:00:00.000Z', 1, 'new', 0, NULL, 1, 1, 'normal', 1)`,
    );
    await migrate(db);
    expect(await db.first('SELECT reminderAsked FROM profile')).toEqual({ reminderAsked: 0 });
  });

  it('upgrades a version 3 database: v4 adds theme, following the system by default (SPEC §8.10)', async () => {
    const db = await createTestDb();
    await migrate(db, { to: 3 });
    await db.run(
      `INSERT INTO profile (id, courseId, createdAt, dailyGoal, startingPoint, reminderEnabled, reminderTime,
         freezesHeld, showStreak, speechRate, soundEffects, reminderAsked)
       VALUES (1, 'en-tr', '2026-10-18T09:00:00.000Z', 1, 'new', 0, NULL, 1, 1, 'normal', 1, 1)`,
    );
    await migrate(db);
    expect(await db.first('SELECT theme FROM profile')).toEqual({ theme: 'system' });
    await expect(db.run("UPDATE profile SET theme = 'blue'")).rejects.toThrow();
  });

  it('is safe to run twice and keeps existing data', async () => {
    const db = await createTestDb();
    await migrate(db);
    await db.run("INSERT INTO answer_report (exerciseId, answer, reportedAt) VALUES ('e1', 'x', '2026-10-18T10:00:00.000Z')");

    await migrate(db);

    const rows = await db.all('SELECT * FROM answer_report');
    expect(rows).toHaveLength(1);
  });
});
