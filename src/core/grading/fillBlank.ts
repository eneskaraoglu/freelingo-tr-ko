import type { PairLanguages } from '../../lang';
import type { CourseExercise } from '../content/buildCourse';
import { normalizeAnswer } from './normalize';
import { gradeTypeAnswer, type CourseWords } from './typeAnswer';
import type { GradeOutcome } from './types';

type FillBlank = Extract<CourseExercise, { type: 'fillBlank' }>;

// The sentence with its blank filled (first accepted answer unless given).
export const filledSentence = (exercise: FillBlank, word = exercise.answers[0] ?? '') =>
  exercise.sentence.replace('___', word);

// Fill in the blank (SPEC §6.10): a chosen word must be an accepted answer; a
// typed word is graded like a typed target-language answer (case, spacing, typos).
// Feedback always shows the whole sentence.
export function gradeFillBlank(
  exercise: FillBlank,
  answer: { choice?: string; text?: string },
  options: { courseWords: CourseWords; usedHint: boolean; languages: PairLanguages },
): GradeOutcome {
  const correctAnswer = filledSentence(exercise);
  if (answer.choice !== undefined) {
    const lang = options.languages.target;
    const chosen = normalizeAnswer(answer.choice, lang);
    const right = exercise.answers.some((a) => normalizeAnswer(a, lang) === chosen);
    return { result: right ? 'correct' : 'wrong', usedHint: options.usedHint, correctAnswer };
  }
  const outcome = gradeTypeAnswer(
    { ...exercise, type: 'typeAnswer', direction: 'toTarget', prompt: exercise.sentence, answers: exercise.answers },
    answer.text ?? '',
    options,
  );
  return {
    ...outcome,
    correctAnswer,
    ...(outcome.fixedAnswer ? { fixedAnswer: filledSentence(exercise, outcome.fixedAnswer) } : {}),
  };
}
