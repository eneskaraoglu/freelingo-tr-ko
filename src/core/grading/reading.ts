import type { CourseExercise } from '../content/buildCourse';
import type { GradeOutcome } from './types';

type Reading = Extract<CourseExercise, { type: 'reading' }>;

// Reading (SPEC §6.12): right only when every question is right.
// `questionsRight` is the score; `correctAnswer` lists the right answer to each missed one.
export function gradeReading(exercise: Reading, chosen: readonly number[]): GradeOutcome {
  const missed = exercise.questions.filter((q, i) => chosen[i] !== q.answerIndex);
  const right = exercise.questions.length - missed.length;
  return {
    result: missed.length === 0 ? 'correct' : 'wrong',
    usedHint: false,
    questionsRight: `${right}/${exercise.questions.length}`,
    ...(missed.length ? { correctAnswer: missed.map((q) => `${q.prompt} → ${q.choices[q.answerIndex]}`).join('; ') } : {}),
  };
}
