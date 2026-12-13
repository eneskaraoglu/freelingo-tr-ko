import { buildCourse } from '../content/buildCourse';
import { validCourse } from '../content/__tests__/fixtures';
import { computePath } from '../path';
import {
  computeStats,
  courseProgress,
  dailyXp,
  learnedByCefr,
  longestStreak,
  reviewStats,
  sectionProgress,
  totalXp,
  wordCounts,
  xpInLastDays,
} from '../stats';
import type { DailyActivity, ItemMemory, MemoryState, ReviewLogEntry } from '../types';

// SPEC §8.11: everything on the progress screen is derived from stored state.

const day = (date: string, xp = 10, extra: Partial<DailyActivity> = {}): DailyActivity => ({
  date,
  xp,
  lessonsCompleted: xp > 0 ? 1 : 0,
  reviewsCompleted: 0,
  goalMet: xp > 0,
  freezeUsed: false,
  ...extra,
});
const frozen = (date: string) => day(date, 0, { freezeUsed: true });

const memory = (itemId: string, state: MemoryState): ItemMemory => ({
  itemId,
  state,
  difficulty: 5,
  stability: 1,
  due: '2026-10-20T09:00:00.000Z',
  lastReview: null,
  reps: 1,
  lapses: 0,
});
const memories = (...list: ItemMemory[]) => new Map(list.map((m) => [m.itemId, m]));

// Fixture: one section, one unit, two learn lessons teaching hello, yes, no, please.
function course({ withReview = false, levels = {} as Record<string, string> } = {}) {
  const files = validCourse();
  for (const item of files.items.items) if (levels[item.id]) item.cefr = levels[item.id] as typeof item.cefr;
  if (withReview) {
    files.units['u01.json']!.lessons.push({ id: 'en-tr.u01.l03', order: 3, kind: 'unitReview', newItemIds: [], exercises: [] } as never);
  }
  return buildCourse(files);
}

describe('totalXp', () => {
  it('adds up every day', () => {
    expect(totalXp([day('2026-10-18', 15), day('2026-10-19', 10), frozen('2026-10-20')])).toBe(25);
  });

  it('is 0 without activity', () => {
    expect(totalXp([])).toBe(0);
  });
});

describe('longestStreak', () => {
  it('finds the longest run of counted days', () => {
    const days = ['2026-10-01', '2026-10-02', '2026-10-03', '2026-10-05', '2026-10-06'].map((d) => day(d));
    expect(longestStreak(days)).toBe(3);
  });

  it('counts freeze days, like the current streak', () => {
    expect(longestStreak([day('2026-10-01'), frozen('2026-10-02'), day('2026-10-03')])).toBe(3);
  });

  it('ignores days with no learning and no freeze', () => {
    expect(longestStreak([day('2026-10-01'), day('2026-10-02', 0), day('2026-10-03')])).toBe(1);
  });

  it('does not depend on the order of the rows and crosses month ends', () => {
    expect(longestStreak([day('2026-11-01'), day('2026-10-30'), day('2026-10-31')])).toBe(3);
  });

  it('is 0 without activity', () => {
    expect(longestStreak([])).toBe(0);
  });
});

describe('wordCounts', () => {
  it('splits the course words into learned, in progress and not started', () => {
    const m = memories(memory('item.hello', 'review'), memory('item.yes', 'learning'), memory('item.no', 'relearning'));
    expect(wordCounts(course(), m)).toEqual({ learned: 1, inProgress: 2, notStarted: 1, total: 4 });
  });

  it('treats a "new" memory as not started and ignores items outside the course', () => {
    const m = memories(memory('item.hello', 'new'), memory('item.gone', 'review'));
    expect(wordCounts(course(), m)).toEqual({ learned: 0, inProgress: 0, notStarted: 4, total: 4 });
  });
});

describe('learnedByCefr', () => {
  it('counts learned words per level in level order, leaving out levels without words', () => {
    const c = course({ levels: { 'item.no': 'A1', 'item.please': 'A2' } });
    const m = memories(memory('item.hello', 'review'), memory('item.no', 'review'), memory('item.please', 'learning'));
    expect(learnedByCefr(c, m)).toEqual([
      { level: 'preA1', learned: 1, total: 2 },
      { level: 'A1', learned: 1, total: 1 },
      { level: 'A2', learned: 0, total: 1 },
    ]);
  });
});

describe('dailyXp', () => {
  it('lists the last n days oldest first, with 0 for days without activity', () => {
    const days = [day('2026-10-29', 15), day('2026-11-01', 10, { goalMet: true }), day('2026-10-20', 99)];
    expect(dailyXp(days, '2026-11-01', 4)).toEqual([
      { date: '2026-10-29', xp: 15, goalMet: true },
      { date: '2026-10-30', xp: 0, goalMet: false },
      { date: '2026-10-31', xp: 0, goalMet: false },
      { date: '2026-11-01', xp: 10, goalMet: true },
    ]);
  });
});

describe('xpInLastDays', () => {
  it('sums only the window ending today', () => {
    const days = [day('2026-09-20', 50), day('2026-09-21', 5), day('2026-10-20', 10)];
    expect(xpInLastDays(days, '2026-10-20', 30)).toBe(15);
  });
});

describe('sectionProgress', () => {
  it('reports completed and total units per section', () => {
    const c = course();
    const path = computePath(c, { completedLessonIds: new Set(['en-tr.u01.l01', 'en-tr.u01.l02']), startingPoint: 'new' });
    expect(sectionProgress(path)).toEqual([{ id: 'en-tr.s1', title: 'Başlangıç', cefr: 'preA1', completedUnits: 1, totalUnits: 1 }]);
  });
});

describe('courseProgress', () => {
  it('counts learn lessons only and rounds the percent down', () => {
    const c = course({ withReview: true });
    expect(courseProgress(c, new Set(['en-tr.u01.l01', 'en-tr.u01.l03']))).toEqual({ completedLearn: 1, totalLearn: 2, percent: 50 });
  });

  it('rounds down so 100 % means really done', () => {
    const files = validCourse();
    const lessons = files.units['u01.json']!.lessons;
    lessons.push({ ...lessons[1]!, id: 'en-tr.u01.l03', order: 3, newItemIds: [], exercises: [] } as never);
    const c = buildCourse(files);
    expect(courseProgress(c, new Set(['en-tr.u01.l01', 'en-tr.u01.l02'])).percent).toBe(66);
  });

  it('is 0 % for a course without learn lessons', () => {
    const c = course();
    c.lessons = [];
    expect(courseProgress(c, new Set())).toEqual({ completedLearn: 0, totalLearn: 0, percent: 0 });
  });
});

describe('computeStats', () => {
  it('gathers everything the progress screen shows', () => {
    const c = course();
    const days = [day('2026-10-18', 12), day('2026-10-19', 10), day('2026-10-20', 15)];
    const done = new Set(['en-tr.u01.l01']);
    const stats = computeStats({
      course: c,
      days,
      memories: memories(memory('item.hello', 'review')),
      completedLessonIds: done,
      startingPoint: 'new',
      today: '2026-10-20',
    });
    expect(stats).toMatchObject({
      totalXp: 37,
      currentStreak: 3,
      longestStreak: 3,
      daysLearned: 3,
      words: { learned: 1, inProgress: 0, notStarted: 3, total: 4 },
      wordsByCefr: [{ level: 'preA1', learned: 1, total: 4 }],
      xp30Days: 37,
      course: { completedLearn: 1, totalLearn: 2, percent: 50 },
      sections: [{ id: 'en-tr.s1', completedUnits: 0, totalUnits: 1 }],
    });
    expect(stats.last7Days).toHaveLength(7);
    expect(stats.last7Days.at(-1)).toEqual({ date: '2026-10-20', xp: 15, goalMet: true });
    expect(stats.hasActivity).toBe(true);
  });

  it('marks a fresh learner as having no activity yet', () => {
    const stats = computeStats({
      course: course(),
      days: [],
      memories: new Map(),
      completedLessonIds: new Set(),
      startingPoint: 'new',
      today: '2026-10-20',
    });
    expect(stats).toMatchObject({ totalXp: 0, currentStreak: 0, longestStreak: 0, hasActivity: false });
  });
});

describe('reviewStats (SPEC §8.11 "Tekrar", Phase 12 R7)', () => {
  const NOW = '2026-10-18T09:00:00.000Z';
  const entry = (itemId: string, reviewedAt: string, correct: boolean): ReviewLogEntry => ({
    itemId,
    exerciseId: 'e',
    reviewedAt,
    rating: correct ? 3 : 1,
    correct,
    usedHint: false,
    hadTypo: false,
    durationMs: 0,
  });
  const mem = (itemId: string, lastReview: string, stability: number, lapses = 0): ItemMemory => ({
    itemId,
    state: 'review',
    difficulty: 5,
    stability,
    due: '2026-10-25T09:00:00.000Z',
    lastReview,
    reps: 3,
    lapses,
  });
  const course = buildCourse(validCourse());

  it('counts answers in the last 7 and 30 days, the 30-day accuracy, words at risk and the most-lapsed words', () => {
    const log = [
      entry('item.hello', '2026-10-18T08:00:00.000Z', true),
      entry('item.yes', '2026-10-17T08:00:00.000Z', false),
      entry('item.no', '2026-10-05T08:00:00.000Z', true), // inside 30 days, outside 7
      entry('item.no', '2026-09-01T08:00:00.000Z', false), // too old
    ];
    const memories = new Map([
      ['item.hello', mem('item.hello', '2026-10-18T08:00:00.000Z', 3)], // just reviewed: safe
      ['item.yes', mem('item.yes', '2026-10-17T08:00:00.000Z', 3, 2)], // lapsed twice, still fine today
      ['item.no', mem('item.no', '2026-09-01T08:00:00.000Z', 3, 1)], // weeks ago, low stability: at risk
    ]);
    const stats = reviewStats({ log, memories, course, today: '2026-10-18', now: NOW });
    expect(stats.answers7).toBe(2);
    expect(stats.answers30).toBe(3);
    expect(stats.accuracy30).toBeCloseTo(2 / 3);
    expect(stats.atRisk).toBe(1);
    expect(stats.mostLapsed).toEqual([
      { itemId: 'item.yes', text: 'yes', translation: 'evet', lapses: 2 },
      { itemId: 'item.no', text: 'no', translation: 'hayır', lapses: 1 },
    ]);
  });

  it('is all zeros without a log', () => {
    const stats = reviewStats({ log: [], memories: new Map(), course, today: '2026-10-18', now: NOW });
    expect(stats).toEqual({ answers7: 0, answers30: 0, accuracy30: 0, atRisk: 0, mostLapsed: [] });
  });

  it('keeps the five most-lapsed words only', () => {
    const memories = new Map(
      ['item.hello', 'item.yes', 'item.no', 'item.please'].map((id, i) => [id, mem(id, NOW, 3, i + 1)] as const),
    );
    const stats = reviewStats({ log: [], memories, course, today: '2026-10-18', now: NOW });
    expect(stats.mostLapsed.map((w) => w.lapses)).toEqual([4, 3, 2, 1]);
  });
});
