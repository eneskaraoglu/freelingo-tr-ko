import type { ItemMemory } from '../../types';
import { buildReviewQueue, exerciseKindFor, REVIEW_SESSION_SIZE } from '../reviewQueue';

const NOW = '2026-10-18T09:00:00.000Z';
const END_OF_DAY = '2026-10-18T20:59:59.999Z'; // local midnight in Türkiye (UTC+3)

// lastReview and stability decide retrievability: older review and lower
// stability = more at risk of being forgotten.
const mem = (itemId: string, due: string, lastReview: string, stability: number): ItemMemory => ({
  itemId,
  state: 'review',
  difficulty: 5,
  stability,
  due,
  lastReview,
  reps: 3,
  lapses: 0,
});

describe('buildReviewQueue (SPEC §5.5)', () => {
  const memories = [
    mem('item.safe', '2026-10-18T08:00:00.000Z', '2026-10-10T08:00:00.000Z', 20),
    mem('item.risky', '2026-10-15T08:00:00.000Z', '2026-10-01T08:00:00.000Z', 2),
    mem('item.middle', '2026-10-17T08:00:00.000Z', '2026-10-10T08:00:00.000Z', 5),
    mem('item.tonight', '2026-10-18T20:00:00.000Z', '2026-10-15T08:00:00.000Z', 4),
    mem('item.tomorrow', '2026-10-19T10:00:00.000Z', '2026-10-15T08:00:00.000Z', 4),
  ];

  it('includes items due before the end of the local day, most at risk first', () => {
    const queue = buildReviewQueue(memories, { now: NOW, endOfDay: END_OF_DAY });
    expect(queue.map((m) => m.itemId)).toEqual(['item.risky', 'item.middle', 'item.tonight', 'item.safe']);
  });

  it(`limits one session to ${REVIEW_SESSION_SIZE} items`, () => {
    const many = Array.from({ length: 30 }, (_, i) =>
      mem(`item.${i}`, '2026-10-17T08:00:00.000Z', '2026-10-10T08:00:00.000Z', 3),
    );
    expect(buildReviewQueue(many, { now: NOW, endOfDay: END_OF_DAY })).toHaveLength(12);
  });

  it('has no daily cap: every due item is offered, 12 per session, however many were reviewed today (owner 2026-10-30)', () => {
    const many = Array.from({ length: 70 }, (_, i) =>
      mem(`item.${i}`, '2026-10-17T08:00:00.000Z', '2026-10-10T08:00:00.000Z', 3),
    );
    // The queue knows nothing about the day's history, so the 61st due word
    // is served like the first.
    expect(buildReviewQueue(many, { now: NOW, endOfDay: END_OF_DAY })).toHaveLength(REVIEW_SESSION_SIZE);
    expect(buildReviewQueue(many.slice(60), { now: NOW, endOfDay: END_OF_DAY })).toHaveLength(10);
  });

  it('ignores items that are still new', () => {
    const newItem: ItemMemory = { ...mem('item.new', NOW, NOW, 0), state: 'new', lastReview: null };
    expect(buildReviewQueue([newItem], { now: NOW, endOfDay: END_OF_DAY })).toEqual([]);
  });
});

describe('exerciseKindFor (SPEC §5.5)', () => {
  it('uses recognition below 7 days of stability and production from 7 days', () => {
    expect(exerciseKindFor(mem('a', NOW, NOW, 6.99))).toBe('recognition');
    expect(exerciseKindFor(mem('a', NOW, NOW, 7))).toBe('production');
  });
});
