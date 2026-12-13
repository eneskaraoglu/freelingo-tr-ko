import { editDistance } from '../editDistance';

describe('editDistance (Damerau–Levenshtein, adjacent swaps count as 1)', () => {
  it.each([
    ['thank', 'thank', 0],
    ['thank', 'thnak', 1], // swap
    ['thank', 'than', 1], // delete
    ['thank', 'thankk', 1], // insert
    ['thank', 'thenk', 1], // replace
    ['abc', 'xyz', 3],
    ['thank', 'thnka', 2], // a swap plus a move is more than one edit
    ['', 'abc', 3],
    ['güle', 'gule', 1],
  ])('%s → %s = %i', (a, b, d) => {
    expect(editDistance(a, b)).toBe(d);
    expect(editDistance(b, a)).toBe(d);
  });
});
