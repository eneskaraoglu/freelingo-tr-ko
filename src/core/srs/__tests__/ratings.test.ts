import type { MemoryState } from '../../types';
import { keepFirstRatings, ratingsForAnswer } from '../ratings';

// SPEC §3.3: how one answer becomes FSRS ratings per item.
const exercise = { itemIds: ['item.i', 'item.am', 'item.ali'], targetItemIds: ['item.am'] };
const states: Record<string, MemoryState | undefined> = {
  'item.i': 'review',
  'item.am': 'new',
  'item.ali': undefined, // never seen
};
const stateOf = (id: string) => states[id];

describe('ratingsForAnswer', () => {
  it('rates only target items Again when the answer is wrong', () => {
    expect(ratingsForAnswer(exercise, { result: 'wrong', usedHint: false }, stateOf)).toEqual([
      { itemId: 'item.am', rating: 1 },
    ]);
  });

  it('rates target items Hard when right with a typo', () => {
    expect(ratingsForAnswer(exercise, { result: 'correctWithTypo', usedHint: false }, stateOf)).toEqual([
      { itemId: 'item.am', rating: 2 },
    ]);
  });

  it('rates target items Hard when right after a hint', () => {
    expect(ratingsForAnswer(exercise, { result: 'correct', usedHint: true }, stateOf)).toEqual([
      { itemId: 'item.am', rating: 2 },
    ]);
  });

  it('rates targets Good and other already-learned items Good when right first try', () => {
    expect(ratingsForAnswer(exercise, { result: 'correct', usedHint: false }, stateOf)).toEqual([
      { itemId: 'item.am', rating: 3 },
      { itemId: 'item.i', rating: 3 },
    ]);
  });
});

describe('keepFirstRatings', () => {
  it('keeps only the first rating per item within a lesson (SPEC §3.3)', () => {
    let lesson = new Map<string, 1 | 2 | 3 | 4>();
    lesson = keepFirstRatings(lesson, [{ itemId: 'item.am', rating: 1 }]);
    lesson = keepFirstRatings(lesson, [
      { itemId: 'item.am', rating: 3 },
      { itemId: 'item.i', rating: 3 },
    ]);
    expect([...lesson]).toEqual([
      ['item.am', 1],
      ['item.i', 3],
    ]);
  });
});
