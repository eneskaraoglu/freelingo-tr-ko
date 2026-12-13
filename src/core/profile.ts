import type { DailyGoal, Profile, StartingPoint } from './types';

// The profile saved at the end of onboarding (SPEC §8.2). Reminders stay off
// until the learner is asked after the first lesson (SPEC §7.8).
export function createInitialProfile(input: {
  courseId: string;
  now: string;
  dailyGoal: DailyGoal;
  startingPoint: StartingPoint;
}): Profile {
  return {
    courseId: input.courseId,
    createdAt: input.now,
    dailyGoal: input.dailyGoal,
    startingPoint: input.startingPoint,
    reminderEnabled: false,
    reminderTime: null,
    freezesHeld: 1,
    showStreak: true,
    speechRate: 'normal',
    soundEffects: true,
    reminderAsked: false,
    theme: 'system',
  };
}
