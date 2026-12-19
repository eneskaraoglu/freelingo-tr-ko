import type { CourseExercise } from '../content/buildCourse';
import { answerSide } from '../content/direction';
import { filledSentence } from '../grading/fillBlank';

// The target-language answer the feedback panel can read aloud (SPEC §8.4),
// or null when the answer is in the source language (the target prompt then
// has its own button) or the exercise has many answers or its own audio
// (pairs, dialogue, reading, speaking).
export function targetAnswer(exercise: CourseExercise): string | null {
  switch (exercise.type) {
    case 'selectMeaning':
      return answerSide(exercise.direction) === 'target' ? (exercise.choices[exercise.answerIndex] ?? null) : null;
    case 'wordBank':
      return answerSide(exercise.direction) === 'target' ? exercise.answer : null;
    case 'typeAnswer':
      return answerSide(exercise.direction) === 'target' ? (exercise.answers[0] ?? null) : null;
    case 'listenTap':
      return exercise.answer;
    case 'fillBlank':
      return filledSentence(exercise);
    default:
      return null;
  }
}
