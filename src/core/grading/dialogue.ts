import type { CourseExercise } from '../content/buildCourse';
import type { GradeOutcome } from './types';

type Dialogue = Extract<CourseExercise, { type: 'dialogue' }>;

// Dialogue (SPEC §6.11): the chosen reply against the authored answer.
export function gradeDialogue(exercise: Dialogue, chosenIndex: number): GradeOutcome {
  return {
    result: chosenIndex === exercise.answerIndex ? 'correct' : 'wrong',
    usedHint: false,
    correctAnswer: exercise.choices[exercise.answerIndex]!,
  };
}
