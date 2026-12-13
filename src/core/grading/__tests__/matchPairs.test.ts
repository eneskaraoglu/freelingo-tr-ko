import type { Exercise } from '../../content/schema';
import { emptyMatch, gradeMatchPairs, isMatchComplete, tapMatch } from '../matchPairs';

type MatchPairs = Extract<Exercise, { type: 'matchPairs' }>;

const exercise: MatchPairs = {
  id: 'm1',
  type: 'matchPairs',
  itemIds: ['item.hello', 'item.yes', 'item.no', 'item.please'],
  targetItemIds: ['item.hello', 'item.yes', 'item.no', 'item.please'],
  pairs: [
    { itemId: 'item.hello', target: 'hello', source: 'merhaba' },
    { itemId: 'item.yes', target: 'yes', source: 'evet' },
    { itemId: 'item.no', target: 'no', source: 'hayır' },
    { itemId: 'item.please', target: 'please', source: 'lütfen' },
  ],
};

describe('tapMatch', () => {
  it('matches a pair when both sides belong to the same item', () => {
    let s = tapMatch(emptyMatch(), { side: 'target', itemId: 'item.hello' });
    expect(s.selectedTarget).toBe('item.hello');
    s = tapMatch(s, { side: 'source', itemId: 'item.hello' });
    expect([...s.matched]).toEqual(['item.hello']);
    expect(s.selectedTarget).toBeNull();
    expect(s.selectedSource).toBeNull();
  });

  it('works in either order (Turkish first)', () => {
    let s = tapMatch(emptyMatch(), { side: 'source', itemId: 'item.yes' });
    s = tapMatch(s, { side: 'target', itemId: 'item.yes' });
    expect([...s.matched]).toEqual(['item.yes']);
  });

  it('records a mismatch for both items and clears the selection', () => {
    let s = tapMatch(emptyMatch(), { side: 'target', itemId: 'item.hello' });
    s = tapMatch(s, { side: 'source', itemId: 'item.yes' });
    expect([...s.mismatched].sort()).toEqual(['item.hello', 'item.yes']);
    expect(s.matched.size).toBe(0);
    expect(s.lastMismatch).toEqual({ target: 'item.hello', source: 'item.yes' });
    expect(s.selectedTarget).toBeNull();
  });

  it('replaces the selection when the same side is tapped twice', () => {
    let s = tapMatch(emptyMatch(), { side: 'target', itemId: 'item.hello' });
    s = tapMatch(s, { side: 'target', itemId: 'item.no' });
    expect(s.selectedTarget).toBe('item.no');
  });

  it('ignores taps on items that are already matched', () => {
    let s = tapMatch(emptyMatch(), { side: 'target', itemId: 'item.hello' });
    s = tapMatch(s, { side: 'source', itemId: 'item.hello' });
    const after = tapMatch(s, { side: 'target', itemId: 'item.hello' });
    expect(after).toEqual(s);
  });

  it('is complete when every pair is matched', () => {
    let s = emptyMatch();
    for (const p of exercise.pairs) {
      expect(isMatchComplete(exercise, s)).toBe(false);
      s = tapMatch(tapMatch(s, { side: 'target', itemId: p.itemId }), { side: 'source', itemId: p.itemId });
    }
    expect(isMatchComplete(exercise, s)).toBe(true);
  });
});

describe('gradeMatchPairs (SPEC §6.2: graded per item)', () => {
  it('is correct when there was no mismatch', () => {
    expect(gradeMatchPairs(exercise, { mismatched: [] })).toEqual({
      result: 'correct',
      usedHint: false,
      itemResults: { 'item.hello': 'correct', 'item.yes': 'correct', 'item.no': 'correct', 'item.please': 'correct' },
      message: '4/4',
    });
  });

  it('marks only the mismatched items wrong, and the exercise as wrong', () => {
    expect(gradeMatchPairs(exercise, { mismatched: ['item.hello', 'item.yes'] })).toEqual({
      result: 'wrong',
      usedHint: false,
      itemResults: { 'item.hello': 'wrong', 'item.yes': 'wrong', 'item.no': 'correct', 'item.please': 'correct' },
      message: '2/4',
    });
  });
});
