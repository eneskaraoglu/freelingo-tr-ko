// XP for one completed session (SPEC §7.2): no speed bonus, no multipliers.
export const SESSION_XP = 10;
export const MAX_ACCURACY_BONUS = 5;

export type XpBreakdown = { base: number; bonus: number; isReplay: boolean; total: number };

export function sessionXp(input: { firstTryCorrect: number; isReplay: boolean }): XpBreakdown {
  const bonus = Math.min(MAX_ACCURACY_BONUS, input.firstTryCorrect);
  const full = SESSION_XP + bonus;
  return {
    base: SESSION_XP,
    bonus,
    isReplay: input.isReplay,
    total: input.isReplay ? Math.floor(full / 2) : full,
  };
}
