import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

import released from '../../../content/en-tr/released.json';
import { listDailyActivity } from '../dailyActivityRepo';
import { getLessonProgress } from '../lessonProgressRepo';
import { listMemories } from '../memoryRepo';
import { migrate, SCHEMA_VERSION } from '../migrations';
import { getProfile } from '../profileRepo';
import { listReviewLogForItem } from '../reviewLogRepo';
import { createTestDb } from './testDb';

// Every Google Play release's learner data must survive an update to the
// current app: build that release's database schema, fill it with the data
// it writes, upgrade, read it back. One sample per schema version: the first
// release that shipped it has releases/<version>.sql.
const firstPerSchema = [...new Map([...released.releases].reverse().map((r) => [r.schemaVersion, r])).values()];

describe('updating from a released version keeps all learner progress', () => {
  it.each(firstPerSchema.map((r) => [r.version, r.schemaVersion] as const))('from %s (schema v%i)', async (version, schemaVersion) => {
    const file = join(__dirname, 'releases', `${version}.sql`);
    expect(existsSync(file)).toBe(true); // add releases/<version>.sql for every new schema version
    const db = await createTestDb();
    await migrate(db, { to: schemaVersion });
    await db.exec(readFileSync(file, 'utf8'));

    await migrate(db);

    const version_ = await db.first<{ value: string }>("SELECT value FROM meta WHERE key = 'schemaVersion'");
    expect(Number(version_?.value)).toBe(SCHEMA_VERSION);
    expect(await getProfile(db)).toMatchObject({
      dailyGoal: 2,
      reminderEnabled: true,
      reminderTime: '19:30',
      speechRate: 'slow',
      soundEffects: false,
      reminderAsked: true,
      theme: 'system',
    });
    const memories = await listMemories(db);
    expect(memories.map((m) => [m.itemId, m.state, m.due])).toEqual(
      expect.arrayContaining([
        ['item.hello', 'review', '2026-10-21T09:00:00.000Z'],
        ['item.cat', 'learning', '2026-10-18T09:40:00.000Z'],
      ]),
    );
    expect(await getLessonProgress(db, 'en-tr.u01.l01')).toMatchObject({ timesCompleted: 2, bestAccuracy: 0.9 });
    expect(await getLessonProgress(db, 'en-tr.u01.l02')).toMatchObject({ timesCompleted: 1 });
    expect((await listDailyActivity(db)).map((d) => [d.date, d.xp, d.goalMet])).toEqual(
      expect.arrayContaining([
        ['2026-10-17', 12, false],
        ['2026-10-18', 27, true],
      ]),
    );
    expect(await listReviewLogForItem(db, 'item.cat')).toHaveLength(1);
  });
});
