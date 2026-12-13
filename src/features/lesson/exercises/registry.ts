import type { ComponentType } from 'react';

import type { CourseExercise } from '../../../core/content/buildCourse';
import type { ExerciseType } from '../../../core/content/schema';
import type { GradeOutcome } from '../../../core/grading/types';
import type { PairLanguages } from '../../../lang';
import { dialogue } from './DialogueExercise';
import { fillBlank } from './FillBlankExercise';
import { listenTap } from './ListenTapExercise';
import { matchPairs } from './MatchPairsExercise';
import { reading } from './ReadingExercise';
import { selectMeaning } from './SelectMeaningExercise';
import { speak } from './SpeakExercise';
import { typeAnswer } from './TypeAnswerExercise';
import { wordBank } from './WordBankExercise';

// Each exercise type plugs in a screen and a grading function. `answer` is
// whatever the screen collects (an index, tiles, text); null until the
// learner has given one, which keeps "Check" disabled.
export type ExerciseProps<E, A> = {
  exercise: E;
  answer: A | null;
  onAnswer: (answer: A | null) => void;
  locked: boolean; // true after Check: the answer can no longer change
  outcome?: GradeOutcome | null; // set after Check, so choices can show right/wrong (SPEC §6.5)
  onCantListen?: () => void; // listening exercises only (SPEC §8.9)
  onCantSpeak?: () => void; // speaking exercises only (SPEC §6.9)
  // Answers and grades in one step; for exercises that check themselves.
  onSelfCheck?: (answer: A) => void;
};

export type ExerciseDefinition<E, A> = {
  Component: ComponentType<ExerciseProps<E, A>>;
  // `languages` are the course's (src/lang), so grading stays a pure function.
  grade: (exercise: E, answer: A, languages: PairLanguages) => GradeOutcome;
  // Graded as soon as the learner answers, with no "Check" button (speak).
  checksItself?: boolean;
};

type Of<T extends ExerciseType> = Extract<CourseExercise, { type: T }>;

export const EXERCISES: { [T in ExerciseType]?: ExerciseDefinition<Of<T>, any> } = {
  selectMeaning,
  matchPairs,
  wordBank,
  listenTap,
  typeAnswer,
  speak,
  fillBlank,
  dialogue,
  reading,
};

export const isSupported = (type: ExerciseType): boolean => EXERCISES[type] !== undefined;

export const definitionFor = (exercise: CourseExercise) => EXERCISES[exercise.type] as ExerciseDefinition<CourseExercise, any>;
