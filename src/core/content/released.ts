import type { Course } from './buildCourse';

// What each published release contained (content/<pairId>/released.json).
// Learner progress is stored by lesson ID (lesson_progress) and item ID
// (item_memory), so a later update must keep every released lesson and
// item, and an item must keep its text: changing "cat" to "dog" would turn
// a learner's memory of one word into a schedule for another (SPEC §3.2).
// Exercise IDs only appear in logs and may change.
export type Release = {
  version: string;
  versionCode: number;
  date: string;
  schemaVersion: number; // learner database version the release shipped (src/data/migrations.ts)
  lessonIds: string[];
  items: Record<string, string>; // item ID → target-language text
};

export type ReleasedContent = { releases: Release[] };

export function snapshotRelease(
  course: Course,
  meta: Pick<Release, 'version' | 'versionCode' | 'date' | 'schemaVersion'>,
): Release {
  return {
    ...meta,
    lessonIds: course.lessons.map((l) => l.id),
    items: Object.fromEntries([...course.items.values()].map((i) => [i.id, i.text])),
  };
}

// Problems that would lose or corrupt learners' progress; empty when safe.
export function checkReleased(course: Course, released: ReleasedContent): string[] {
  const lessons = new Set(course.lessons.map((l) => l.id));
  const problems: string[] = [];
  for (const release of released.releases) {
    for (const id of release.lessonIds) {
      if (!lessons.has(id)) problems.push(`lesson ${id} (released in ${release.version}) is missing`);
    }
    for (const [id, text] of Object.entries(release.items)) {
      const item = course.items.get(id);
      if (!item) problems.push(`item ${id} (released in ${release.version}) is missing`);
      else if (item.text !== text) {
        problems.push(`item ${id} changed from "${text}" to "${item.text}" since ${release.version}; add a new item instead`);
      }
    }
  }
  return [...new Set(problems)];
}

// Saved progress only for content the app has (older backups can hold more).
export const knownMemories = <M extends { itemId: string }>(course: Course, memories: M[]): M[] =>
  memories.filter((m) => course.items.has(m.itemId));
export const knownLessonProgress = <P extends { lessonId: string }>(course: Course, progress: P[]): P[] =>
  progress.filter((p) => course.lessons.some((l) => l.id === p.lessonId));
