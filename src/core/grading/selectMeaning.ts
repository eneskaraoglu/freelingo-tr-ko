import type { Exercise } from '../content/schema';
import type { GradeOutcome } from './types';

type SelectMeaning = Extract<Exercise, { type: 'selectMeaning' }>;

// Correct when the chosen index equals answerIndex (SPEC §6.2). Indices
// refer to the authored order, not the shuffled order shown on screen.
export function gradeSelectMeaning(exercise: SelectMeaning, chosenIndex: number): GradeOutcome {
  return {
    result: chosenIndex === exercise.answerIndex ? 'correct' : 'wrong',
    usedHint: false,
    correctAnswer: exercise.choices[exercise.answerIndex],
  };
}
