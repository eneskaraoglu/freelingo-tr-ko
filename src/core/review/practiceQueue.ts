import type { Course, CourseSection, CourseUnit } from '../content/buildCourse';
import { REVIEW_SESSION_SIZE } from '../srs/reviewQueue';
import { retrievability } from '../srs/scheduler';
import type { ItemMemory } from '../types';

// Practice outside the due reviews (SPEC §5.5): the learner picks weak
// words, recent mistakes, or a unit / section. Pure; the screen supplies
// the memories (known words only) and the clock.

export type PracticeMode =
  | { kind: 'weak' }
  | { kind: 'mistakes'; recentMistakeIds: readonly string[] }
  | { kind: 'items'; itemIds: readonly string[] };

const learned = (m: ItemMemory) => m.state !== 'new';

export function buildPracticeQueue(
  memories: readonly ItemMemory[],
  mode: PracticeMode,
  options: { now: string; endOfDay: string; size?: number },
): ItemMemory[] {
  const size = options.size ?? REVIEW_SESSION_SIZE;
  const endOfDay = Date.parse(options.endOfDay);
  const byWeakness = (list: ItemMemory[]) =>
    list
      .map((m) => ({ m, r: retrievability(m, options.now) }))
      .sort((a, b) => a.r - b.r || b.m.lapses - a.m.lapses || a.m.itemId.localeCompare(b.m.itemId))
      .map(({ m }) => m);

  switch (mode.kind) {
    case 'weak':
      // Not due: due words belong to the review session.
      return byWeakness(memories.filter((m) => learned(m) && Date.parse(m.due) > endOfDay)).slice(0, size);
    case 'mistakes': {
      const byId = new Map(memories.filter(learned).map((m) => [m.itemId, m]));
      const seen = new Set<string>();
      const queue: ItemMemory[] = [];
      for (const id of mode.recentMistakeIds) {
        const m = byId.get(id);
        if (m && !seen.has(id)) {
          seen.add(id);
          queue.push(m);
        }
      }
      return queue.slice(0, size);
    }
    case 'items': {
      const wanted = new Set(mode.itemIds);
      return byWeakness(memories.filter((m) => learned(m) && wanted.has(m.itemId))).slice(0, size);
    }
  }
}

// How many learned words could be practised right now (not due).
export function weakCount(memories: readonly ItemMemory[], options: { endOfDay: string }): number {
  const endOfDay = Date.parse(options.endOfDay);
  return memories.filter((m) => learned(m) && Date.parse(m.due) > endOfDay).length;
}

export type PracticeScope = {
  section: CourseSection;
  itemIds: string[];
  units: { unit: CourseUnit; itemIds: string[] }[];
};

// Sections and units with at least one learned word, in path order, for
// the "Ünite seç" picker.
export function practiceScopes(course: Course, memories: readonly ItemMemory[]): PracticeScope[] {
  const known = new Set(memories.filter(learned).map((m) => m.itemId));
  return course.sections.flatMap((section) => {
    const units = course.units
      .filter((u) => u.sectionId === section.id)
      .map((unit) => ({
        unit,
        itemIds: course.lessons.filter((l) => l.unitId === unit.id).flatMap((l) => l.newItemIds).filter((id) => known.has(id)),
      }))
      .filter((u) => u.itemIds.length > 0);
    return units.length ? [{ section, itemIds: units.flatMap((u) => u.itemIds), units }] : [];
  });
}
