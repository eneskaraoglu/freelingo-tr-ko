import type { Exercise } from '../content/schema';
import type { GradeOutcome } from './types';

type MatchPairs = Extract<Exercise, { type: 'matchPairs' }>;
export type Side = 'en' | 'tr';

// Tapping state of a matchPairs exercise. Items are identified by itemId on
// both sides; a pair matches when both taps name the same item.
export type MatchState = {
  selectedEn: string | null;
  selectedTr: string | null;
  matched: ReadonlySet<string>;
  mismatched: ReadonlySet<string>;
  lastMismatch: { en: string; tr: string } | null;
};

export const emptyMatch = (): MatchState => ({
  selectedEn: null,
  selectedTr: null,
  matched: new Set(),
  mismatched: new Set(),
  lastMismatch: null,
});

export function tapMatch(s: MatchState, tap: { side: Side; itemId: string }): MatchState {
  if (s.matched.has(tap.itemId)) return s;
  const selectedEn = tap.side === 'en' ? tap.itemId : s.selectedEn;
  const selectedTr = tap.side === 'tr' ? tap.itemId : s.selectedTr;
  if (selectedEn === null || selectedTr === null) return { ...s, selectedEn, selectedTr, lastMismatch: null };

  if (selectedEn === selectedTr) {
    return { ...s, selectedEn: null, selectedTr: null, matched: new Set([...s.matched, selectedEn]), lastMismatch: null };
  }
  // Both words of a wrong pair were mixed up (SPEC §6.2).
  return {
    ...s,
    selectedEn: null,
    selectedTr: null,
    mismatched: new Set([...s.mismatched, selectedEn, selectedTr]),
    lastMismatch: { en: selectedEn, tr: selectedTr },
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
