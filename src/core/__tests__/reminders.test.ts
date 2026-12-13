import { addReminderMinutes, planReminders, shouldOfferReminderBackoff } from '../reminders';
import type { DailyActivity } from '../types';

// Tests run in Europe/Istanbul (UTC+3). 2026-10-18 12:00 local.
const NOW = new Date('2026-10-18T09:00:00.000Z');
const learned = (date: string): DailyActivity => ({
  date,
  xp: 10,
  lessonsCompleted: 1,
  reviewsCompleted: 0,
  goalMet: true,
  freezeUsed: false,
});

describe('planReminders (SPEC §7.8)', () => {
  it('plans one reminder a day for the next 7 days at the chosen local time', () => {
    const plan = planReminders({ time: '19:00', now: NOW, goalMetToday: false, messageCount: 8, seed: 'x' });
    expect(plan).toHaveLength(7);
    expect(plan[0]!.at.toISOString()).toBe('2026-10-18T16:00:00.000Z'); // 19:00 Istanbul
    expect(plan[6]!.at.toISOString()).toBe('2026-10-24T16:00:00.000Z');
  });

  it('skips today when the goal is already met', () => {
    const plan = planReminders({ time: '19:00', now: NOW, goalMetToday: true, messageCount: 8, seed: 'x' });
    expect(plan[0]!.at.toISOString()).toBe('2026-10-19T16:00:00.000Z');
    expect(plan).toHaveLength(7);
  });

  it("skips today when today's time has already passed", () => {
    const plan = planReminders({ time: '08:30', now: NOW, goalMetToday: false, messageCount: 8, seed: 'x' });
    expect(plan[0]!.at.toISOString()).toBe('2026-10-19T05:30:00.000Z');
  });

  it('rotates messages and never repeats one of the last 3', () => {
    const plan = planReminders({ time: '19:00', now: NOW, goalMetToday: false, messageCount: 8, seed: 'x' });
    plan.forEach((r, i) => {
      const lastThree = plan.slice(Math.max(0, i - 3), i).map((p) => p.messageIndex);
      expect(lastThree).not.toContain(r.messageIndex);
      expect(r.messageIndex).toBeGreaterThanOrEqual(0);
      expect(r.messageIndex).toBeLessThan(8);
    });
  });

  it('gives the same plan for the same input', () => {
    const input = { time: '19:00', now: NOW, goalMetToday: false, messageCount: 8, seed: 'x' };
    expect(planReminders(input)).toEqual(planReminders(input));
  });
});

describe('addReminderMinutes', () => {
  it('steps the time and wraps around midnight', () => {
    expect(addReminderMinutes('19:00', 30)).toBe('19:30');
    expect(addReminderMinutes('23:30', 30)).toBe('00:00');
    expect(addReminderMinutes('00:00', -30)).toBe('23:30');
  });
});

describe('shouldOfferReminderBackoff (SPEC §7.8)', () => {
  it('offers to change the time or pause after 3 days without activity while reminders are on', () => {
    expect(shouldOfferReminderBackoff({ reminderEnabled: true, days: [learned('2026-10-14')], today: '2026-10-18' })).toBe(true);
  });

  it('does not offer it after only 2 inactive days', () => {
    expect(shouldOfferReminderBackoff({ reminderEnabled: true, days: [learned('2026-10-15')], today: '2026-10-18' })).toBe(false);
  });

  it('does not offer it when reminders are off or there is no history', () => {
    expect(shouldOfferReminderBackoff({ reminderEnabled: false, days: [learned('2026-10-01')], today: '2026-10-18' })).toBe(false);
    expect(shouldOfferReminderBackoff({ reminderEnabled: true, days: [], today: '2026-10-18' })).toBe(false);
  });
});
