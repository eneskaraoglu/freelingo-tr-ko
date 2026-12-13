import type { MemoryState, Rating } from '../types';

export type GradeResult = 'correct' | 'correctWithTypo' | 'wrong';
export type ItemRating = { itemId: string; rating: Rating };

// SPEC §3.3. Only target items take the blame for a wrong answer; other
// items get credit only when the answer was right first try and they are
// already past "new".
export function ratingsForAnswer(
  exercise: { itemIds: string[]; targetItemIds: string[] },
  answer: { result: GradeResult; usedHint: boolean },
  stateOf: (itemId: string) => MemoryState | undefined,
): ItemRating[] {
  const targets = exercise.targetItemIds;

  if (answer.result === 'wrong') return targets.map((itemId) => ({ itemId, rating: 1 }));
  if (answer.result === 'correctWithTypo' || answer.usedHint) {
    return targets.map((itemId) => ({ itemId, rating: 2 }));
  }

  const others = exercise.itemIds.filter((id) => {
    if (targets.includes(id)) return false;
    const state = stateOf(id);
    return state !== undefined && state !== 'new';
  });
  return [...targets, ...others].map((itemId) => ({ itemId, rating: 3 }));
}

// An item is rated at most once per lesson: the first answer counts
// (SPEC §3.3, §5.4). Returns a new map.
export function keepFirstRatings(
  lesson: ReadonlyMap<string, Rating>,
  ratings: ItemRating[],
): Map<string, Rating> {
  const next = new Map(lesson);
  for (const { itemId, rating } of ratings) {
    if (!next.has(itemId)) next.set(itemId, rating);
  }
  return next;
}
