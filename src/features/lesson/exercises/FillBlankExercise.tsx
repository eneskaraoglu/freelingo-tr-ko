import { useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { useApp } from '../../../app/AppContext';
import type { CourseExercise } from '../../../core/content/buildCourse';
import { courseWords as wordsOfCourse } from '../../../core/content/courseWords';
import { filledSentence, gradeFillBlank } from '../../../core/grading/fillBlank';
import type { CourseWords } from '../../../core/grading/typeAnswer';
import { seededShuffle } from '../../../core/shuffle';
import { t } from '../../../i18n';
import { useSpeakTarget } from '../../audio/useSpeakTarget';
import { choiceStatus } from '../../../core/choiceStatus';
import { ChoiceCard } from '../../ui/ChoiceCard';
import { space, useTheme, useThemedStyles, type Palette } from '../../ui/theme';
import type { ExerciseDefinition, ExerciseProps } from './registry';

type FillBlank = Extract<CourseExercise, { type: 'fillBlank' }>;
// courseWords travels with a typed answer so grading stays a pure function.
type Answer = { choice: string } | { text: string; courseWords: CourseWords };

const BLANK = '____';

// Fill in the blank (SPEC §6.10): pick the missing word, or type it when the
// exercise has no choices. The chosen word is shown in the sentence and
// spoken (SPEC §8.4); the whole sentence can be heard after Check.
function FillBlankExercise({ exercise, answer, onAnswer, locked, outcome }: ExerciseProps<FillBlank, Answer>) {
  const styles = useThemedStyles(makeStyles);
  const say = useSpeakTarget();
  const colors = useTheme();
  const { course } = useApp();
  const courseWords = useMemo(() => wordsOfCourse(course), [course]);
  const [text, setText] = useState('');
  const choices = exercise.choices ? seededShuffle(exercise.choices, exercise.id) : null;
  const chosen = answer && 'choice' in answer ? answer.choice : null;

  return (
    <View style={styles.container}>
      <Text accessibilityRole="header" style={styles.instruction}>
        {t.lesson.fillBlank}
      </Text>
      <Text style={styles.sentence}>{filledSentence(exercise, chosen ?? BLANK)}</Text>
      {exercise.translation ? <Text style={styles.translation}>{exercise.translation}</Text> : null}
      {choices ? (
        <View accessibilityRole="radiogroup" style={styles.choices}>
          {choices.map((c) => (
            <ChoiceCard
              key={c}
              role="radio"
              title={c}
              selected={chosen === c}
              disabled={locked}
              status={choiceStatus({
                graded: !!outcome,
                value: c,
                chosen: chosen ?? null,
                correct: choices.find((x) => exercise.answers.includes(x)) ?? null,
              })}
              onPress={() => {
                onAnswer({ choice: c });
                say(c);
              }}
            />
          ))}
        </View>
      ) : (
        <TextInput
          accessibilityLabel={t.lesson.fillBlankType}
          placeholderTextColor={colors.muted}
          placeholder={t.lesson.fillBlankType}
          value={text}
          editable={!locked}
          onChangeText={(value) => {
            setText(value);
            onAnswer(value.trim() ? { text: value, courseWords } : null);
          }}
          autoCorrect={false}
          autoCapitalize="none"
          spellCheck={false}
          style={styles.input}
        />
      )}
    </View>
  );
}

export const fillBlank: ExerciseDefinition<FillBlank, Answer> = {
  Component: FillBlankExercise,
  grade: (exercise, answer, languages) =>
    'choice' in answer
      ? gradeFillBlank(exercise, { choice: answer.choice }, { courseWords: { source: new Set(), target: new Set() }, usedHint: false, languages })
      : gradeFillBlank(exercise, { text: answer.text }, { courseWords: answer.courseWords, usedHint: false, languages }),
};

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  container: { gap: space.md },
  instruction: { fontSize: 17, color: colors.muted },
  sentence: { fontSize: 26, fontWeight: '700', color: colors.text },
  translation: { fontSize: 18, color: colors.muted },
  choices: { gap: space.md },
  input: {
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: 12,
    padding: space.md,
    fontSize: 18,
    color: colors.text,
  },
});
