import type { Course } from './content/buildCourse';
import { localDateString } from './dates';
import { computePath, type LearningPath } from './path';
import { retrievability } from './srs/scheduler';
import { addDays, countsForStreak, currentStreak, totalDaysLearned } from './streak';
import type { DailyActivity, ItemMemory, ReviewLogEntry, StartingPoint } from './types';

// Numbers for the progress screen (SPEC §8.11). Everything is derived from
// stored learner state; nothing here is saved.

const CEFR_ORDER = ['preA1', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export const totalXp = (days: readonly DailyActivity[]): number => days.reduce((sum, d) => sum + d.xp, 0);

// Longest run of consecutive counted days (freeze days count, SPEC §7.4).
export function longestStreak(days: readonly DailyActivity[]): number {
  const counted = new Set(days.filter(countsForStreak).map((d) => d.date));
  let best = 0;
  for (const date of counted) {
    if (counted.has(addDays(date, -1))) continue; // not the start of a run
    let run = 1;
    while (counted.has(addDays(date, run))) run++;
    best = Math.max(best, run);
  }
  return best;
}

// Words the course teaches, in path order, each once.
const courseWords = (course: Course): string[] => [...new Set(course.lessons.flatMap((l) => l.newItemIds))];

export type WordCounts = { learned: number; inProgress: number; notStarted: number; total: number };

export function wordCounts(course: Course, memories: ReadonlyMap<string, ItemMemory>): WordCounts {
  const counts = { learned: 0, inProgress: 0, notStarted: 0, total: 0 };
  for (const id of courseWords(course)) {
    const state = memories.get(id)?.state;
    counts.total++;
    if (state === 'review') counts.learned++;
    else if (state === 'learning' || state === 'relearning') counts.inProgress++;
    else counts.notStarted++;
  }
  return counts;
}

export type LevelCount = { level: string; learned: number; total: number };

export function learnedByCefr(course: Course, memories: ReadonlyMap<string, ItemMemory>): LevelCount[] {
  const byLevel = new Map<string, LevelCount>();
  for (const id of courseWords(course)) {
    const level = course.items.get(id)?.cefr;
    if (!level) continue;
    const entry = byLevel.get(level) ?? { level, learned: 0, total: 0 };
    entry.total++;
    if (memories.get(id)?.state === 'review') entry.learned++;
    byLevel.set(level, entry);
  }
  return [...byLevel.values()].sort((a, b) => CEFR_ORDER.indexOf(a.level) - CEFR_ORDER.indexOf(b.level));
}

export type DayXp = { date: string; xp: number; goalMet: boolean };

// The last n days ending today, oldest first; days without a row show 0.
export function dailyXp(days: readonly DailyActivity[], today: string, n: number): DayXp[] {
  const byDate = new Map(days.map((d) => [d.date, d]));
  return Array.from({ length: n }, (_, i) => {
    const date = addDays(today, i - n + 1);
    const d = byDate.get(date);
    return { date, xp: d?.xp ?? 0, goalMet: d?.goalMet ?? false };
  });
}

export const xpInLastDays = (days: readonly DailyActivity[], today: string, n: number): number =>
  dailyXp(days, today, n).reduce((sum, d) => sum + d.xp, 0);

export type SectionProgress = { id: string; title: string; cefr: string; completedUnits: number; totalUnits: number };

export const sectionProgress = (path: LearningPath): SectionProgress[] =>
  path.sections.map((s) => ({
    id: s.section.id,
    title: s.section.title,
    cefr: s.section.cefr,
    completedUnits: s.completedUnits,
    totalUnits: s.totalUnits,
  }));

export type CourseProgress = { completedLearn: number; totalLearn: number; percent: number };

// Learn lessons only; rounded down so 100 % means everything is done.
export function courseProgress(course: Course, completedLessonIds: ReadonlySet<string>): CourseProgress {
  const learn = course.lessons.filter((l) => l.kind === 'learn');
  const completedLearn = learn.filter((l) => completedLessonIds.has(l.id)).length;
  const percent = learn.length === 0 ? 0 : Math.floor((100 * completedLearn) / learn.length);
  return { completedLearn, totalLearn: learn.length, percent };
}

export type Stats = {
  totalXp: number;
  currentStreak: number;
  longestStreak: number;
  daysLearned: number;
  words: WordCounts;
  wordsByCefr: LevelCount[];
  last7Days: DayXp[];
  xp30Days: number;
  sections: SectionProgress[];
  course: CourseProgress;
  hasActivity: boolean;
};

export function computeStats(input: {
  course: Course;
  days: readonly DailyActivity[];
  memories: ReadonlyMap<string, ItemMemory>;
  completedLessonIds: ReadonlySet<string>;
  startingPoint: StartingPoint;
  today: string;
}): Stats {
  const { course, days, memories, completedLessonIds, startingPoint, today } = input;
  const path = computePath(course, { completedLessonIds, startingPoint });
  const daysLearned = totalDaysLearned(days);
  return {
    totalXp: totalXp(days),
    currentStreak: currentStreak(days, today),
    longestStreak: longestStreak(days),
    daysLearned,
    words: wordCounts(course, memories),
    wordsByCefr: learnedByCefr(course, memories),
    last7Days: dailyXp(days, today, 7),
    xp30Days: xpInLastDays(days, today, 30),
    sections: sectionProgress(path),
    course: courseProgress(course, completedLessonIds),
    hasActivity: daysLearned > 0 || completedLessonIds.size > 0,
  };
}

// Review and practice numbers (SPEC §8.11 "Tekrar", Phase 12). The log
// also holds first answers from learn lessons, so these are "answers", not
// pure reviews. Words at risk: learned, with a retrievability under 0.85.
export const AT_RISK_RETRIEVABILITY = 0.85;
const MOST_LAPSED = 5;

export type LapsedWord = { itemId: string; text: string; translation: string; lapses: number };
export type ReviewStats = {
  answers7: number;
  answers30: number;
  accuracy30: number; // share of right answers in the last 30 days, 0–1
  atRisk: number;
  mostLapsed: LapsedWord[];
};

export function reviewStats(input: {
  log: readonly ReviewLogEntry[];
  memories: ReadonlyMap<string, ItemMemory>;
  course: Course;
  today: string; // local date
  now: string; // ISO instant, for retrievability
}): ReviewStats {
  const { log, memories, course, today, now } = input;
  const since = (n: number) => addDays(today, 1 - n);
  const inLast = (n: number) => log.filter((e) => localDateString(new Date(e.reviewedAt)) >= since(n));
  const last30 = inLast(30);
  const learned = courseWords(course)
    .map((id) => memories.get(id))
    .filter((m): m is ItemMemory => m !== undefined && m.state !== 'new');
  const mostLapsed = learned
    .filter((m) => m.lapses > 0)
    .sort((a, b) => b.lapses - a.lapses || a.itemId.localeCompare(b.itemId))
    .slice(0, MOST_LAPSED)
    .map((m) => {
      const item = course.items.get(m.itemId)!;
      return { itemId: m.itemId, text: item.text, translation: item.translations[0] ?? '', lapses: m.lapses };
    });
  return {
    answers7: inLast(7).length,
    answers30: last30.length,
    accuracy30: last30.length === 0 ? 0 : last30.filter((e) => e.correct).length / last30.length,
    atRisk: learned.filter((m) => retrievability(m, now) < AT_RISK_RETRIEVABILITY).length,
    mostLapsed,
  };
}
