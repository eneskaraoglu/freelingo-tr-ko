import { buildCourse } from '../../content/buildCourse';
import { validCourse } from '../../content/__tests__/fixtures';
import type { ItemMemory } from '../../types';
import { buildPracticeQueue, practiceScopes, weakCount } from '../practiceQueue';

const NOW = '2026-10-18T09:00:00.000Z';
const END_OF_DAY = '2026-10-18T20:59:59.999Z';

const mem = (itemId: string, due: string, lastReview: string, stability: number, extra: Partial<ItemMemory> = {}): ItemMemory => ({
  itemId,
  state: 'review',
  difficulty: 5,
  stability,
  due,
  lastReview,
  reps: 3,
  lapses: 0,
  ...extra,
});

// Not due: all due tomorrow or later. Retrievability: older review and
// lower stability = weaker.
const memories = [
  mem('item.strong', '2026-10-30T08:00:00.000Z', '2026-10-17T08:00:00.000Z', 30),
  mem('item.weak', '2026-10-19T08:00:00.000Z', '2026-10-12T08:00:00.000Z', 4),
  mem('item.weaker', '2026-10-19T08:00:00.000Z', '2026-10-10T08:00:00.000Z', 3),
  mem('item.due', '2026-10-17T08:00:00.000Z', '2026-10-10T08:00:00.000Z', 2), // due: belongs to the review, not practice
  { ...mem('item.new', NOW, NOW, 0), state: 'new' as const, lastReview: null },
];

describe('buildPracticeQueue (SPEC §5.5 practice)', () => {
  it('weak: learned words that are not due, weakest first', () => {
    const queue = buildPracticeQueue(memories, { kind: 'weak' }, { now: NOW, endOfDay: END_OF_DAY });
    expect(queue.map((m) => m.itemId)).toEqual(['item.weaker', 'item.weak', 'item.strong']);
  });

  it('weak: with equal retrievability, more lapses come first', () => {
    const a = mem('item.a', '2026-10-19T08:00:00.000Z', '2026-10-12T08:00:00.000Z', 4);
    const b = mem('item.b', '2026-10-19T08:00:00.000Z', '2026-10-12T08:00:00.000Z', 4, { lapses: 3 });
    const queue = buildPracticeQueue([a, b], { kind: 'weak' }, { now: NOW, endOfDay: END_OF_DAY });
    expect(queue.map((m) => m.itemId)).toEqual(['item.b', 'item.a']);
  });

  it('caps a session at 12 words', () => {
    const many = Array.from({ length: 30 }, (_, i) => mem(`item.${i}`, '2026-10-25T08:00:00.000Z', '2026-10-10T08:00:00.000Z', 5));
    expect(buildPracticeQueue(many, { kind: 'weak' }, { now: NOW, endOfDay: END_OF_DAY })).toHaveLength(12);
  });

  it('mistakes: keeps the given order, each word once, and skips unknown or new words', () => {
    const ids = ['item.strong', 'item.weak', 'item.strong', 'item.new', 'item.missing', 'item.due'];
    const queue = buildPracticeQueue(memories, { kind: 'mistakes', recentMistakeIds: ids }, { now: NOW, endOfDay: END_OF_DAY });
    expect(queue.map((m) => m.itemId)).toEqual(['item.strong', 'item.weak', 'item.due']);
  });

  it('items: only the chosen learned words, weakest first', () => {
    const queue = buildPracticeQueue(
      memories,
      { kind: 'items', itemIds: ['item.strong', 'item.weaker', 'item.new', 'item.missing'] },
      { now: NOW, endOfDay: END_OF_DAY },
    );
    expect(queue.map((m) => m.itemId)).toEqual(['item.weaker', 'item.strong']);
  });
});

describe('weakCount', () => {
  it('counts learned words that are not due', () => {
    expect(weakCount(memories, { endOfDay: END_OF_DAY })).toBe(3);
  });
});

describe('practiceScopes (SPEC §5.5 "Ünite seç")', () => {
  // Fixture: s1 → u01 → l01 (hello, yes), l02 (no, please).
  const course = buildCourse(validCourse());

  it('lists sections and units with their learned words, skipping units with none', () => {
    const learned = [mem('item.hello', '2026-10-19T08:00:00.000Z', '2026-10-12T08:00:00.000Z', 4)];
    const scopes = practiceScopes(course, learned);
    expect(scopes).toEqual([
      {
        section: course.sections[0],
        itemIds: ['item.hello'],
        units: [{ unit: course.units[0], itemIds: ['item.hello'] }],
      },
    ]);
  });

  it('is empty before anything is learned', () => {
    expect(practiceScopes(course, [])).toEqual([]);
    const onlyNew: ItemMemory = { ...mem('item.hello', NOW, NOW, 0), state: 'new', lastReview: null };
    expect(practiceScopes(course, [onlyNew])).toEqual([]);
  });
});
