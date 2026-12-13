import { localDateString } from './dates';
import { seededShuffle } from './shuffle';
import { addDays } from './streak';
import type { DailyActivity } from './types';

// Local reminder rules (SPEC §7.8). Reminders are planned as one-off
// notifications for the next days, so "none once today's goal is met" and
// rotating texts are possible; the plan is rebuilt whenever the app opens or
// a session ends.

export const REMINDER_DAYS_AHEAD = 7;
export const MIN_REMINDER_MESSAGES = 4; // > the 3-message no-repeat window
const BACKOFF_DAYS = 3;

export type PlannedReminder = { at: Date; messageIndex: number };

function atLocalTime(date: string, time: string): Date {
  const [y, m, d] = date.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  return new Date(y!, m! - 1, d!, hh!, mm!, 0, 0);
}

export function planReminders(input: {
  time: string; // local "HH:MM"
  now: Date;
  goalMetToday: boolean;
  messageCount: number;
  seed: string;
}): PlannedReminder[] {
  const today = localDateString(input.now);
  const firstToday = !input.goalMetToday && atLocalTime(today, input.time) > input.now;
  const start = firstToday ? today : addDays(today, 1);

  const order = seededShuffle(
    Array.from({ length: input.messageCount }, (_, i) => i),
    `${input.seed}:${start}`,
  );
  // Take messages round-robin from a shuffled order: with more messages than
  // the no-repeat window, none of the last 3 can come back.
  return Array.from({ length: REMINDER_DAYS_AHEAD }, (_, i) => ({
    at: atLocalTime(addDays(start, i), input.time),
    messageIndex: order[i % order.length]!,
  }));
}

export function addReminderMinutes(time: string, minutes: number): string {
  const [hh, mm] = time.split(':').map(Number);
  const total = (((hh! * 60 + mm! + minutes) % 1440) + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

// After 3+ days in a row without activity while reminders are on, ask once
// whether to change the time or pause, instead of sending more (SPEC §7.8).
export function shouldOfferReminderBackoff(input: {
  reminderEnabled: boolean;
  days: readonly DailyActivity[];
  today: string;
}): boolean {
  if (!input.reminderEnabled) return false;
  const active = input.days.filter((d) => d.lessonsCompleted + d.reviewsCompleted > 0).map((d) => d.date);
  const last = active.sort().at(-1);
  if (!last) return false;
  let inactive = 0;
  for (let d = addDays(last, 1); d < input.today; d = addDays(d, 1)) inactive++;
  return inactive >= BACKOFF_DAYS;
}
