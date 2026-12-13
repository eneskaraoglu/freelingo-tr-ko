import { mixReviews, reviewSlotsFor } from '../mixReviews';

describe('reviewSlotsFor (SPEC §5.4: ~1 review per 3 new items, max 3)', () => {
  it.each([
    [0, 0],
    [2, 0],
    [3, 1],
    [6, 2],
    [9, 3],
    [10, 3],
  ])('%i new items → %i review items', (newItems, slots) => {
    expect(reviewSlotsFor(newItems)).toBe(slots);
  });
});

describe('mixReviews', () => {
  const lesson = ['l1', 'l2', 'l3', 'l4', 'l5', 'l6', 'l7', 'l8', 'l9'];

  it('spreads review exercises evenly through the lesson', () => {
    expect(mixReviews(lesson, ['r1', 'r2'])).toEqual(['l1', 'l2', 'l3', 'r1', 'l4', 'l5', 'l6', 'r2', 'l7', 'l8', 'l9']);
  });

  it('never starts the lesson with a review', () => {
    expect(mixReviews(['l1', 'l2'], ['r1'])[0]).toBe('l1');
  });

  it('keeps the lesson unchanged when there is nothing to mix in', () => {
    expect(mixReviews(lesson, [])).toEqual(lesson);
  });
});
