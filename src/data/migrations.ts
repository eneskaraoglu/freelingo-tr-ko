import { withTransaction, type Db } from './db';

// Each entry upgrades the schema by one version. Never edit a released
// migration; add a new one instead.
const MIGRATIONS: string[] = [
  // 1 – learner state tables (SPEC §3.2)
  `
  CREATE TABLE meta (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE profile (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    courseId TEXT NOT NULL,
    createdAt TEXT NOT NULL,
    dailyGoal INTEGER NOT NULL CHECK (dailyGoal BETWEEN 1 AND 3),
    reminderEnabled INTEGER NOT NULL CHECK (reminderEnabled IN (0, 1)),
    reminderTime TEXT CHECK (reminderTime IS NULL OR reminderTime GLOB '[0-2][0-9]:[0-5][0-9]'),
    freezesHeld INTEGER NOT NULL CHECK (freezesHeld BETWEEN 0 AND 2),
    showStreak INTEGER NOT NULL CHECK (showStreak IN (0, 1)),
    speechRate TEXT NOT NULL CHECK (speechRate IN ('normal', 'slow')),
    soundEffects INTEGER NOT NULL CHECK (soundEffects IN (0, 1))
  );

  CREATE TABLE item_memory (
    itemId TEXT PRIMARY KEY,
    state TEXT NOT NULL CHECK (state IN ('new', 'learning', 'review', 'relearning')),
    difficulty REAL NOT NULL,
    stability REAL NOT NULL,
    due TEXT NOT NULL,
    lastReview TEXT,
    reps INTEGER NOT NULL,
    lapses INTEGER NOT NULL
  );
  CREATE INDEX item_memory_due ON item_memory (due);

  CREATE TABLE review_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    itemId TEXT NOT NULL,
    exerciseId TEXT NOT NULL,
    reviewedAt TEXT NOT NULL,
    rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 4),
    correct INTEGER NOT NULL CHECK (correct IN (0, 1)),
    usedHint INTEGER NOT NULL CHECK (usedHint IN (0, 1)),
    hadTypo INTEGER NOT NULL CHECK (hadTypo IN (0, 1)),
    durationMs INTEGER NOT NULL
  );
  CREATE INDEX review_log_item ON review_log (itemId, reviewedAt);

  CREATE TABLE lesson_progress (
    lessonId TEXT PRIMARY KEY,
    firstCompletedAt TEXT NOT NULL,
    timesCompleted INTEGER NOT NULL CHECK (timesCompleted >= 1),
    bestAccuracy REAL NOT NULL CHECK (bestAccuracy BETWEEN 0 AND 1)
  );

  CREATE TABLE daily_activity (
    date TEXT PRIMARY KEY CHECK (date GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
    xp INTEGER NOT NULL,
    lessonsCompleted INTEGER NOT NULL,
    reviewsCompleted INTEGER NOT NULL,
    goalMet INTEGER NOT NULL CHECK (goalMet IN (0, 1)),
    freezeUsed INTEGER NOT NULL CHECK (freezeUsed IN (0, 1))
  );

  CREATE TABLE answer_report (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    exerciseId TEXT NOT NULL,
    answer TEXT NOT NULL,
    reportedAt TEXT NOT NULL
  );
  `,
  // 2 – onboarding starting point (SPEC §4.3)
  `
  ALTER TABLE profile ADD COLUMN startingPoint TEXT NOT NULL DEFAULT 'new'
    CHECK (startingPoint IN ('new', 'basics'));
  `,
  // 3 – whether the reminder question was asked after the first lesson (SPEC §8.6)
  `
  ALTER TABLE profile ADD COLUMN reminderAsked INTEGER NOT NULL DEFAULT 0
    CHECK (reminderAsked IN (0, 1));
  `,
  // 4 – light / dark / system theme (SPEC §8.10)
  `
  ALTER TABLE profile ADD COLUMN theme TEXT NOT NULL DEFAULT 'system'
    CHECK (theme IN ('system', 'light', 'dark'));
  `,
];

export const SCHEMA_VERSION = MIGRATIONS.length;

async function currentVersion(db: Db): Promise<number> {
  const table = await db.first<{ name: string }>(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'meta'",
  );
  if (!table) return 0;
  const row = await db.first<{ value: string }>("SELECT value FROM meta WHERE key = 'schemaVersion'");
  return row ? Number(row.value) : 0;
}

// `to` exists so tests can build an older database and upgrade it.
export async function migrate(db: Db, options: { to?: number } = {}): Promise<void> {
  const from = await currentVersion(db);
  const to = options.to ?? SCHEMA_VERSION;
  for (let version = from + 1; version <= to; version++) {
    await withTransaction(db, async () => {
      await db.exec(MIGRATIONS[version - 1]!);
      await db.run("INSERT OR REPLACE INTO meta (key, value) VALUES ('schemaVersion', ?)", [String(version)]);
    });
  }
}
