// Due reviews inside a learn lesson (SPEC §5.4): about 1 review per 3 new
// items, at most 3, spread evenly and never first.

export const MAX_REVIEWS_IN_LESSON = 3;

export const reviewSlotsFor = (newItems: number): number => Math.min(MAX_REVIEWS_IN_LESSON, Math.floor(newItems / 3));

export function mixReviews<T>(lesson: readonly T[], reviews: readonly T[]): T[] {
  if (reviews.length === 0) return [...lesson];
  const result: T[] = [];
  let next = 0;
  lesson.forEach((exercise, i) => {
    result.push(exercise);
    // After lesson exercise i+1, insert the reviews whose turn has come.
    while (next < reviews.length && i + 1 === Math.max(1, Math.floor((lesson.length * (next + 1)) / (reviews.length + 1)))) {
      result.push(reviews[next]!);
      next++;
    }
  });
  return [...result, ...reviews.slice(next)];
}
