import { useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { useApp } from '../../../app/AppContext';
import type { CourseExercise } from '../../../core/content/buildCourse';
import { courseWords as wordsOfCourse } from '../../../core/content/courseWords';
import { gradeTypeAnswer, type CourseWords } from '../../../core/grading/typeAnswer';
import { t } from '../../../i18n';
import { space, useTheme, useThemedStyles, type Palette } from '../../ui/theme';
import { PromptWithHints } from './PromptWithHints';
import type { ExerciseDefinition, ExerciseProps } from './registry';

type TypeAnswer = Extract<CourseExercise, { type: 'typeAnswer' }>;
// courseWords travels with the answer so grading stays a pure function.
type Answer = { text: string; usedHint: boolean; courseWords: CourseWords };

function TypeAnswerExercise({ exercise, onAnswer, locked }: ExerciseProps<TypeAnswer, Answer>) {
  const styles = useThemedStyles(makeStyles);
  const colors = useTheme();
  const { course } = useApp();
  const courseWords = useMemo(() => wordsOfCourse(course), [course]);
  const [text, setText] = useState('');
  const [usedHint, setUsedHint] = useState(false);
  const report = (value: string, hinted: boolean) =>
    onAnswer(value.trim() ? { text: value, usedHint: hinted, courseWords } : null);

  return (
    <View style={styles.container}>
      <Text accessibilityRole="header" style={styles.instruction}>
        {t.lesson.typeAnswer[exercise.direction]}
      </Text>
      <PromptWithHints
        prompt={exercise.prompt}
        direction={exercise.direction}
        itemIds={exercise.itemIds}
        locked={locked}
        onHint={() => {
          setUsedHint(true);
          report(text, true);
        }}
      />
      <TextInput
        accessibilityLabel={t.lesson.typeHere}
        placeholderTextColor={colors.muted}
        placeholder={t.lesson.typeHere}
        value={text}
        editable={!locked}
        onChangeText={(value) => {
          setText(value);
          report(value, usedHint);
        }}
        autoCorrect={false}
        autoCapitalize="none"
        spellCheck={false}
        multiline
        style={styles.input}
      />
      </View>
    );
  }

export const typeAnswer: ExerciseDefinition<TypeAnswer, Answer> = {
  Component: TypeAnswerExercise,
  grade: (exercise, answer, languages) => gradeTypeAnswer(exercise, answer.text, { ...answer, languages }),
};

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  container: { gap: space.md },
  instruction: { fontSize: 17, color: colors.muted },
  input: {
    minHeight: 96,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: 12,
    padding: space.md,
    fontSize: 18,
    color: colors.text,
    textAlignVertical: 'top',
  },
});
