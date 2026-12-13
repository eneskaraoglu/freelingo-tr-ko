import type { GradeOutcome } from '../grading/types';
import { keepFirstRatings, ratingsForAnswer, type ItemRating } from '../srs/ratings';
import type { MemoryState, Rating } from '../types';

// One run through a lesson or review session (SPEC §5.4). Pure: every
// function returns a new session.

export type SessionExercise = { id: string; itemIds: string[]; targetItemIds: string[] };

export type SessionRating = {
  rating: Rating;
  exerciseId: string;
  correct: boolean;
  usedHint: boolean;
  hadTypo: boolean;
};

export type Session = {
  exercises: ReadonlyMap<string, SessionExercise>;
  queue: string[];
  position: number;
  requeued: ReadonlySet<string>;
  firstResults: ReadonlyMap<string, boolean>; // exerciseId → right on first try
  ratings: ReadonlyMap<string, SessionRating>; // itemId → first rating
};

export function createSession(exercises: SessionExercise[]): Session {
  return {
    exercises: new Map(exercises.map((e) => [e.id, e])),
    queue: exercises.map((e) => e.id),
    position: 0,
    requeued: new Set(),
    firstResults: new Map(),
    ratings: new Map(),
  };
}

export const currentExerciseId = (s: Session): string | null => s.queue[s.position] ?? null;
export const isFinished = (s: Session): boolean => s.position >= s.queue.length;
export const progress = (s: Session) => ({ done: s.position, total: s.queue.length });

export const firstTryCorrect = (s: Session): number => [...s.firstResults.values()].filter(Boolean).length;

// Share of exercises answered right on the first try (0–1).
export function accuracy(s: Session): number {
  if (s.firstResults.size === 0) return 0;
  return [...s.firstResults.values()].filter(Boolean).length / s.firstResults.size;
}

function itemRatings(
  exercise: SessionExercise,
  outcome: GradeOutcome,
  stateOf: (itemId: string) => MemoryState | undefined,
): ItemRating[] {
  if (!outcome.itemResults) return ratingsForAnswer(exercise, outcome, stateOf);
  // Graded per item (matchPairs): each item rated on its own result.
  return Object.entries(outcome.itemResults).flatMap(([itemId, result]) =>
    ratingsForAnswer({ itemIds: [itemId], targetItemIds: [itemId] }, { result, usedHint: outcome.usedHint }, stateOf),
  );
}

// Drops the current and all later queue entries that match, without a
// result or rating ("can't listen now", SPEC §8.9).
export function removeUpcoming(s: Session, matches: (exerciseId: string) => boolean): Session {
  const done = s.queue.slice(0, s.position);
  const upcoming = s.queue.slice(s.position).filter((id) => !matches(id));
  return { ...s, queue: [...done, ...upcoming] };
}

export function answerCurrent(
  s: Session,
  outcome: GradeOutcome,
  stateOf: (itemId: string) => MemoryState | undefined,
): Session {
  const exerciseId = currentExerciseId(s);
  if (exerciseId === null) return s;
  if (outcome.selfCheck) return { ...s, position: s.position + 1 };
  const exercise = s.exercises.get(exerciseId)!;
  const firstTry = !s.firstResults.has(exerciseId);

  const queue = [...s.queue];
  const requeued = new Set(s.requeued);
  if (outcome.result === 'wrong' && !requeued.has(exerciseId)) {
    queue.push(exerciseId);
    requeued.add(exerciseId);
  }

  const firstResults = new Map(s.firstResults);
  if (firstTry) firstResults.set(exerciseId, outcome.result !== 'wrong');

  // Only the first answer per item counts (SPEC §3.3).
  const fresh = itemRatings(exercise, outcome, stateOf).filter((r) => !s.ratings.has(r.itemId));
  const kept = keepFirstRatings(new Map([...s.ratings].map(([id, r]) => [id, r.rating])), fresh);
  const ratings = new Map(s.ratings);
  for (const { itemId } of fresh) {
    const rating = kept.get(itemId)!;
    const itemResult = outcome.itemResults?.[itemId] ?? outcome.result;
    ratings.set(itemId, {
      rating,
      exerciseId,
      correct: itemResult !== 'wrong',
      usedHint: outcome.usedHint,
      hadTypo: itemResult === 'correctWithTypo',
    });
  }

  return { ...s, queue, requeued, firstResults, ratings, position: s.position + 1 };
}

// Items whose first answer in this session was wrong, in answer order
// (SPEC §8.5: the results screen lists them as English – Turkish).
export function wrongItemIds(s: Session): string[] {
  return [...s.ratings].filter(([, r]) => !r.correct).map(([itemId]) => itemId);
}
