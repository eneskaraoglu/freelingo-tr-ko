import type { LangSide } from '../../lang';
import type { Exercise } from '../content/schema';
import type { GradeOutcome } from './types';

type MatchPairs = Extract<Exercise, { type: 'matchPairs' }>;
// The two columns: target-language words and their source-language meanings.
export type Side = LangSide;

// Tapping state of a matchPairs exercise. Items are identified by itemId on
// both sides; a pair matches when both taps name the same item.
export type MatchState = {
  selectedTarget: string | null;
  selectedSource: string | null;
  matched: ReadonlySet<string>;
  mismatched: ReadonlySet<string>;
  lastMismatch: { target: string; source: string } | null;
};

export const emptyMatch = (): MatchState => ({
  selectedTarget: null,
  selectedSource: null,
  matched: new Set(),
  mismatched: new Set(),
  lastMismatch: null,
});

export function tapMatch(s: MatchState, tap: { side: Side; itemId: string }): MatchState {
  if (s.matched.has(tap.itemId)) return s;
  const selectedTarget = tap.side === 'target' ? tap.itemId : s.selectedTarget;
  const selectedSource = tap.side === 'source' ? tap.itemId : s.selectedSource;
  if (selectedTarget === null || selectedSource === null) return { ...s, selectedTarget, selectedSource, lastMismatch: null };

  if (selectedTarget === selectedSource) {
    return { ...s, selectedTarget: null, selectedSource: null, matched: new Set([...s.matched, selectedTarget]), lastMismatch: null };
  }
  // Both words of a wrong pair were mixed up (SPEC §6.2).
  return {
    ...s,
    selectedTarget: null,
    selectedSource: null,
    mismatched: new Set([...s.mismatched, selectedTarget, selectedSource]),
    lastMismatch: { target: selectedTarget, source: selectedSource },
  };
}

export const isMatchComplete = (exercise: MatchPairs, s: MatchState): boolean =>
  exercise.pairs.every((p) => s.matched.has(p.itemId));

// Graded per item: an item involved in any mismatch is wrong, the rest are
// right. The exercise as a whole is wrong if anything was mismatched, so it
// comes back once at the end of the lesson.
export function gradeMatchPairs(exercise: MatchPairs, answer: { mismatched: readonly string[] }): GradeOutcome {
  const wrong = new Set(answer.mismatched);
  const itemResults = Object.fromEntries(
    exercise.pairs.map((p) => [p.itemId, wrong.has(p.itemId) ? ('wrong' as const) : ('correct' as const)]),
  );
  const right = exercise.pairs.filter((p) => !wrong.has(p.itemId)).length;
  return {
    result: right === exercise.pairs.length ? 'correct' : 'wrong',
    usedHint: false,
    itemResults,
    message: `${right}/${exercise.pairs.length}`,
  };
}
