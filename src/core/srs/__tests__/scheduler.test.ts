import type { ItemMemory } from '../../types';
import { applyRating, initMemory, isDue, retrievability, SRS_PARAMETERS } from '../scheduler';

const T0 = '2026-10-18T09:00:00.000Z';
const DAY_MS = 24 * 60 * 60 * 1000;
const daysBetween = (a: string, b: string) => (Date.parse(b) - Date.parse(a)) / DAY_MS;

describe('SRS_PARAMETERS (SPEC §5.2)', () => {
  it('uses the decided parameters', () => {
    expect(SRS_PARAMETERS).toEqual({
      request_retention: 0.9,
      maximum_interval: 365,
      enable_fuzz: true,
      enable_short_term: false,
    });
  });
});

describe('initMemory', () => {
  it('creates a new, immediately due memory with no history', () => {
    expect(initMemory('item.hello', T0)).toEqual({
      itemId: 'item.hello',
      state: 'new',
      difficulty: 0,
      stability: 0,
      due: T0,
      lastReview: null,
      reps: 0,
      lapses: 0,
    });
  });
});

describe('applyRating', () => {
  const fresh = () => initMemory('item.hello', T0);

  it('schedules a new item into the future after Good', () => {
    const m = applyRating(fresh(), 3, T0);
    expect(m.state).toBe('review');
    expect(m.reps).toBe(1);
    expect(m.lastReview).toBe(T0);
    expect(m.stability).toBeGreaterThan(0);
    expect(daysBetween(T0, m.due)).toBeGreaterThanOrEqual(1);
  });

  it('gives longer intervals for better ratings', () => {
    const interval = (rating: 1 | 2 | 3 | 4) => daysBetween(T0, applyRating(fresh(), rating, T0).due);
    expect(interval(1)).toBeLessThan(interval(3));
    expect(interval(2)).toBeLessThanOrEqual(interval(3));
    expect(interval(3)).toBeLessThan(interval(4));
  });

  it('counts a lapse and shortens the interval when a reviewed item is forgotten', () => {
    const learned = applyRating(fresh(), 3, T0);
    const forgotten = applyRating(learned, 1, learned.due);
    const remembered = applyRating(learned, 3, learned.due);

    expect(forgotten.lapses).toBe(1);
    expect(remembered.lapses).toBe(0);
    expect(daysBetween(learned.due, forgotten.due)).toBeLessThan(daysBetween(learned.due, remembered.due));
  });

  it('never schedules further than the maximum interval of 365 days', () => {
    let m: ItemMemory = fresh();
    let now = T0;
    for (let i = 0; i < 15; i++) {
      m = applyRating(m, 4, now);
      expect(daysBetween(now, m.due)).toBeLessThanOrEqual(365);
      now = m.due;
    }
  });

  it('is pure: the same input gives the same output and the input is not changed', () => {
    const input = applyRating(fresh(), 3, T0);
    const copy = { ...input };
    expect(applyRating(input, 3, input.due)).toEqual(applyRating(input, 3, input.due));
    expect(input).toEqual(copy);
  });

  it('accepts a memory read back from storage (round trip)', () => {
    const stored: ItemMemory = JSON.parse(JSON.stringify(applyRating(fresh(), 3, T0)));
    const next = applyRating(stored, 3, stored.due);
    expect(next.reps).toBe(2);
    expect(Date.parse(next.due)).toBeGreaterThan(Date.parse(stored.due));
  });
});

describe('retrievability', () => {
  it('is 1 right after review and falls over time', () => {
    const m = applyRating(initMemory('item.hello', T0), 3, T0);
    const now = retrievability(m, T0);
    const later = retrievability(m, new Date(Date.parse(T0) + 10 * DAY_MS).toISOString());
    expect(now).toBeCloseTo(1, 5);
    expect(later).toBeLessThan(now);
    expect(later).toBeGreaterThan(0);
  });

  it('is 0 for an item never reviewed', () => {
    expect(retrievability(initMemory('item.hello', T0), T0)).toBe(0);
  });
});

describe('isDue', () => {
  it('is true when due is at or before the given time', () => {
    const m = applyRating(initMemory('item.hello', T0), 3, T0);
    expect(isDue(m, m.due)).toBe(true);
    expect(isDue(m, T0)).toBe(false);
  });
});
