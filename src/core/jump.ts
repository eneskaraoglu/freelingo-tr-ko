import type { Course, CourseExercise } from './content/buildCourse';
import { buildReviewExercises } from './review/reviewExercises';
import { seededShuffle } from './shuffle';
import { PRODUCTION_STABILITY_DAYS } from './srs/reviewQueue';
import type { ItemMemory } from './types';

// Jump ahead (SPEC §4.3): a short test on the words a learner would skip to
// reach a section. Passing marks the skipped lessons as completed.
export const JUMP_PASS_ACCURACY = 0.8;
const JUMP_WORDS = 12;

export const jumpPassed = (accuracy: number): boolean => accuracy >= JUMP_PASS_ACCURACY;

// The unfinished lessons of every section before `sectionId`, and a sample
// of their words (seeded, so a retry tests the same words).
export function planJump(course: Course, completedLessonIds: ReadonlySet<string>, sectionId: string) {
  const index = course.sections.findIndex((s) => s.id === sectionId);
  const earlier = new Set(course.sections.slice(0, Math.max(0, index)).map((s) => s.id));
  const units = new Set(course.units.filter((u) => earlier.has(u.sectionId)).map((u) => u.id));
  const skipped = course.lessons.filter((l) => units.has(l.unitId) && !completedLessonIds.has(l.id));
  const words = skipped.flatMap((l) => l.newItemIds);
  return {
    skippedLessonIds: skipped.map((l) => l.id),
    itemIds: seededShuffle(words, sectionId).slice(0, JUMP_WORDS),
  };
}

// One exercise per word, taking turns between recognition and production,
// built like a review session (authored exercises first).
export function jumpExercises(course: Course, itemIds: readonly string[]): CourseExercise[] {
  const memories: ItemMemory[] = itemIds.map((itemId, i) => ({
    itemId,
    state: 'review',
    difficulty: 5,
    stability: i % 2 === 0 ? 1 : PRODUCTION_STABILITY_DAYS,
    due: '1970-01-01T00:00:00.000Z',
    lastReview: null,
    reps: 1,
    lapses: 0,
  }));
  const known = new Set([...course.items.keys()]);
  return buildReviewExercises(course, memories, known);
}
