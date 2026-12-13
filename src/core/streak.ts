import type { DailyActivity } from './types';

// Day, streak, freeze and milestone rules (SPEC §7.4–§7.6). Dates are local
// "YYYY-MM-DD" strings; arithmetic is done on the calendar date only.

export const MAX_FREEZES = 2;
export const FREEZE_EVERY_DAYS = 7;
export const STREAK_MILESTONES = [3, 7, 14, 30, 100, 365];
export const WORD_MILESTONES = [50, 100, 250];

export function addDays(date: string, n: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

const learnedOn = (d: DailyActivity) => d.lessonsCompleted + d.reviewsCompleted > 0;
// A day counts for a streak if the learner learned or a freeze covered it.
export const countsForStreak = (d: DailyActivity) => learnedOn(d) || d.freezeUsed;

// Consecutive counted days ending today, or yesterday if today has no
// activity yet. Freeze days count.
export function currentStreak(days: readonly DailyActivity[], today: string): number {
  const counted = new Set(days.filter(countsForStreak).map((d) => d.date));
  let cursor = counted.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (counted.has(cursor)) {
    streak++;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export const totalDaysLearned = (days: readonly DailyActivity[]): number => days.filter(learnedOn).length;

// If the device date moved backwards, file new activity under the latest
// date already recorded so a day is never counted twice.
export function activityDate(today: string, days: readonly DailyActivity[]): string {
  const latest = days.reduce<string | null>((max, d) => (max === null || d.date > max ? d.date : max), null);
  return latest !== null && latest > today ? latest : today;
}

// On opening the app: cover missed days (between the last counted day and
// today) with freezes, oldest first. Not enough freezes → nothing is used
// and the streak resets; the learner keeps the freezes.
export function planFreezes(
  days: readonly DailyActivity[],
  today: string,
  freezesHeld: number,
): { freezeDates: string[]; freezesLeft: number } {
  const last = days
    .filter(countsForStreak)
    .map((d) => d.date)
    .filter((d) => d < today)
    .sort()
    .at(-1);
  const none = { freezeDates: [], freezesLeft: freezesHeld };
  if (!last) return none;

  const missed: string[] = [];
  for (let d = addDays(last, 1); d < today; d = addDays(d, 1)) missed.push(d);
  if (missed.length === 0 || missed.length > freezesHeld) return none;
  return { freezeDates: missed, freezesLeft: freezesHeld - missed.length };
}

export function earnsFreeze(input: { streakBefore: number; streakAfter: number; freezesHeld: number }): boolean {
  return (
    input.streakAfter > input.streakBefore &&
    input.streakAfter % FREEZE_EVERY_DAYS === 0 &&
    input.freezesHeld < MAX_FREEZES
  );
}

export type Milestone = { kind: 'streak' | 'words'; value: number };

export function milestonesReached(input: {
  streakBefore: number;
  streakAfter: number;
  wordsBefore: number;
  wordsAfter: number;
}): Milestone[] {
  const crossed = (list: number[], before: number, after: number) => list.filter((m) => before < m && after >= m);
  return [
    ...crossed(STREAK_MILESTONES, input.streakBefore, input.streakAfter).map((value) => ({ kind: 'streak' as const, value })),
    ...crossed(WORD_MILESTONES, input.wordsBefore, input.wordsAfter).map((value) => ({ kind: 'words' as const, value })),
  ];
}
