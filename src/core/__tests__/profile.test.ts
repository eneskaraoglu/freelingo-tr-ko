import { createInitialProfile } from '../profile';

describe('createInitialProfile (SPEC §7, §8.2)', () => {
  it('uses the onboarding answers and the spec defaults', () => {
    expect(
      createInitialProfile({
        courseId: 'en-tr',
        now: '2026-10-18T09:00:00.000Z',
        dailyGoal: 2,
        startingPoint: 'basics',
      }),
    ).toEqual({
      courseId: 'en-tr',
      createdAt: '2026-10-18T09:00:00.000Z',
      dailyGoal: 2,
      startingPoint: 'basics',
      reminderEnabled: false, // asked after the first lesson (§7.8)
      reminderTime: null,
      freezesHeld: 1, // §7.5
      showStreak: true, // §7.7
      speechRate: 'normal',
      soundEffects: true,
      reminderAsked: false,
      theme: 'system',
    });
  });
});
