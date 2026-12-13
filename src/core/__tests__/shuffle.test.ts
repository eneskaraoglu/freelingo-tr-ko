import { seededShuffle } from '../shuffle';

describe('seededShuffle', () => {
  const items = ['a', 'b', 'c', 'd', 'e'];

  it('returns a permutation and does not change the input', () => {
    const copy = [...items];
    const result = seededShuffle(items, 'en-tr.u01.l01.e01');
    expect([...result].sort()).toEqual(items);
    expect(items).toEqual(copy);
  });

  it('gives the same order for the same seed', () => {
    expect(seededShuffle(items, 'seed-1')).toEqual(seededShuffle(items, 'seed-1'));
  });

  it('gives different orders for different seeds (at least sometimes)', () => {
    const orders = new Set(['s1', 's2', 's3', 's4', 's5'].map((s) => seededShuffle(items, s).join('')));
    expect(orders.size).toBeGreaterThan(1);
  });
});
