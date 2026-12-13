import { applyJump } from '../applyJump';
import { listLessonProgress } from '../lessonProgressRepo';
import { migrate } from '../migrations';
import { createTestDb } from './testDb';

async function db() {
  const d = await createTestDb();
  await migrate(d);
  return d;
}

describe('applyJump (jump ahead, SPEC §4.3)', () => {
  it('marks every skipped lesson completed when the test is passed', async () => {
    const d = await db();
    expect(await applyJump(d, ['en-tr.u01.l01', 'en-tr.u01.l02'], 0.9, '2026-10-19T10:00:00.000Z')).toBe(true);
    const progress = await listLessonProgress(d);
    expect(progress.map((p) => [p.lessonId, p.bestAccuracy])).toEqual([
      ['en-tr.u01.l01', 0.9],
      ['en-tr.u01.l02', 0.9],
    ]);
  });

  it('changes nothing when the test is failed', async () => {
    const d = await db();
    expect(await applyJump(d, ['en-tr.u01.l01'], 0.5, '2026-10-19T10:00:00.000Z')).toBe(false);
    expect(await listLessonProgress(d)).toEqual([]);
  });
});
