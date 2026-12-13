import { sessionXp } from '../xp';

describe('sessionXp (SPEC §7.2)', () => {
  it('gives 10 XP plus 1 per first-try correct exercise, up to +5', () => {
    expect(sessionXp({ firstTryCorrect: 0, isReplay: false })).toEqual({ base: 10, bonus: 0, isReplay: false, total: 10 });
    expect(sessionXp({ firstTryCorrect: 3, isReplay: false }).total).toBe(13);
    expect(sessionXp({ firstTryCorrect: 9, isReplay: false })).toEqual({ base: 10, bonus: 5, isReplay: false, total: 15 });
  });

  it('gives 50% for a replayed lesson, rounded down', () => {
    expect(sessionXp({ firstTryCorrect: 5, isReplay: true }).total).toBe(7); // 15 / 2 = 7.5
    expect(sessionXp({ firstTryCorrect: 0, isReplay: true }).total).toBe(5);
  });
});
