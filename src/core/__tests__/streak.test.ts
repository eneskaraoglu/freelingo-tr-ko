import {
  activityDate,
  addDays,
  currentStreak,
  earnsFreeze,
  milestonesReached,
  planFreezes,
  totalDaysLearned,
} from '../streak';
import type { DailyActivity } from '../types';

const learned = (date: string): DailyActivity => ({
  date,
  xp: 10,
  lessonsCompleted: 1,
  reviewsCompleted: 0,
  goalMet: true,
  freezeUsed: false,
});
const frozen = (date: string): DailyActivity => ({ ...learned(date), xp: 0, lessonsCompleted: 0, goalMet: false, freezeUsed: true });

describe('addDays', () => {
  it('moves across month and year ends', () => {
    expect(addDays('2026-10-31', 1)).toBe('2026-11-01');
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
  });
});

describe('currentStreak (SPEC §7.4)', () => {
  const days = [learned('2026-10-15'), learned('2026-10-16'), frozen('2026-10-17'), learned('2026-10-18')];

  it('counts consecutive days ending today, freeze days included', () => {
    expect(currentStreak(days, '2026-10-18')).toBe(4);
  });

  it('still counts a streak that ended yesterday when today has no activity yet', () => {
    expect(currentStreak(days, '2026-10-19')).toBe(4);
  });

  it('is 0 after a missed day', () => {
    expect(currentStreak(days, '2026-10-20')).toBe(0);
    expect(currentStreak([], '2026-10-20')).toBe(0);
  });
});

describe('totalDaysLearned (SPEC §7.4)', () => {
  it('counts days with activity and never resets; freeze-only days do not count', () => {
    expect(totalDaysLearned([learned('2026-09-01'), frozen('2026-09-02'), learned('2026-10-18')])).toBe(2);
  });
});

describe('activityDate (SPEC §7.4)', () => {
  it('uses today normally', () => {
    expect(activityDate('2026-10-18', [learned('2026-10-17')])).toBe('2026-10-18');
  });

  it('uses the latest recorded date if the device date moved backwards', () => {
    expect(activityDate('2026-10-17', [learned('2026-10-18')])).toBe('2026-10-18');
  });
});

describe('planFreezes (SPEC §7.5)', () => {
  it('does nothing when no day was missed', () => {
    expect(planFreezes([learned('2026-10-17')], '2026-10-18', 1)).toEqual({ freezeDates: [], freezesLeft: 1 });
  });

  it('covers missed days with freezes, oldest first', () => {
    expect(planFreezes([learned('2026-10-15')], '2026-10-18', 2)).toEqual({
      freezeDates: ['2026-10-16', '2026-10-17'],
      freezesLeft: 0,
    });
  });

  it('keeps the freezes when there are not enough, and the streak resets', () => {
    expect(planFreezes([learned('2026-10-14')], '2026-10-18', 2)).toEqual({ freezeDates: [], freezesLeft: 2 });
  });

  it('does nothing for a learner with no history', () => {
    expect(planFreezes([], '2026-10-18', 1)).toEqual({ freezeDates: [], freezesLeft: 1 });
  });
});

describe('earnsFreeze (SPEC §7.5)', () => {
  it('earns one freeze each time the streak reaches a multiple of 7, up to 2 held', () => {
    expect(earnsFreeze({ streakBefore: 6, streakAfter: 7, freezesHeld: 0 })).toBe(true);
    expect(earnsFreeze({ streakBefore: 13, streakAfter: 14, freezesHeld: 1 })).toBe(true);
    expect(earnsFreeze({ streakBefore: 7, streakAfter: 7, freezesHeld: 0 })).toBe(false); // second session that day
    expect(earnsFreeze({ streakBefore: 6, streakAfter: 7, freezesHeld: 2 })).toBe(false);
    expect(earnsFreeze({ streakBefore: 5, streakAfter: 6, freezesHeld: 0 })).toBe(false);
  });
});

describe('milestonesReached (SPEC §7.6)', () => {
  it('lists the streak and word milestones crossed by this session', () => {
    expect(milestonesReached({ streakBefore: 2, streakAfter: 3, wordsBefore: 48, wordsAfter: 52 })).toEqual([
      { kind: 'streak', value: 3 },
      { kind: 'words', value: 50 },
    ]);
  });

  it('lists nothing when no milestone is crossed', () => {
    expect(milestonesReached({ streakBefore: 3, streakAfter: 3, wordsBefore: 10, wordsAfter: 16 })).toEqual([]);
  });
});
