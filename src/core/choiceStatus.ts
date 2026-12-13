// How a choice is marked after Check (SPEC §6.5): the right choice is
// revealed as correct, the learner's wrong pick is marked wrong, the rest
// stay plain. Before Check nothing is marked.
export type ChoiceStatus = 'correct' | 'wrong' | null;

export function choiceStatus<T>({
  graded,
  value,
  chosen,
  correct,
}: {
  graded: boolean;
  value: T;
  chosen: T | null;
  correct: T | null;
}): ChoiceStatus {
  if (!graded) return null;
  if (correct !== null && value === correct) return 'correct';
  if (chosen !== null && value === chosen) return 'wrong';
  return null;
}
