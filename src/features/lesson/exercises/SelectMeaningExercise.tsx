import { StyleSheet, Text, View } from 'react-native';

import type { CourseExercise } from '../../../core/content/buildCourse';
import { choiceStatus } from '../../../core/choiceStatus';
import { promptSide } from '../../../core/content/direction';
import { gradeSelectMeaning } from '../../../core/grading/selectMeaning';
import { seededShuffle } from '../../../core/shuffle';
import { t } from '../../../i18n';
import { AudioButton } from '../../audio/AudioButton';
import { useSpeakTarget } from '../../audio/useSpeakTarget';
import { ChoiceCard } from '../../ui/ChoiceCard';
import { space, useThemedStyles, type Palette } from '../../ui/theme';
import type { ExerciseDefinition, ExerciseProps } from './registry';

type SelectMeaning = Extract<CourseExercise, { type: 'selectMeaning' }>;

// Answer = index into the authored `choices`; shown in a shuffled order.
// The target language is heard (SPEC §8.4): a play button for a target
// prompt, and a target-language choice is spoken when tapped.
function SelectMeaningExercise({ exercise, answer, onAnswer, locked, outcome }: ExerciseProps<SelectMeaning, number>) {
  const styles = useThemedStyles(makeStyles);
  const say = useSpeakTarget();
  const order = seededShuffle(
    exercise.choices.map((_, i) => i),
    exercise.id,
  );
  const targetPrompt = promptSide(exercise.direction) === 'target';
  const choose = (i: number) => {
    onAnswer(i);
    if (!targetPrompt) say(exercise.choices[i]!);
  };
  return (
    <View style={styles.container}>
      <Text style={styles.instruction}>{t.lesson.selectMeaning[exercise.direction]}</Text>
      <View style={styles.promptRow}>
        <Text accessibilityRole="header" style={styles.prompt}>
          {exercise.prompt}
        </Text>
        {targetPrompt && <AudioButton text={exercise.prompt} label={t.guidebook.play(exercise.prompt)} />}
      </View>
      <View accessibilityRole="radiogroup" style={styles.choices}>
        {order.map((i) => (
          <ChoiceCard
            key={i}
            role="radio"
            title={exercise.choices[i]!}
            selected={answer === i}
            disabled={locked}
            status={choiceStatus({ graded: !!outcome, value: i, chosen: answer, correct: exercise.answerIndex })}
            onPress={() => choose(i)}
          />
        ))}
      </View>
    </View>
  );
}

export const selectMeaning: ExerciseDefinition<SelectMeaning, number> = {
  Component: SelectMeaningExercise,
  grade: gradeSelectMeaning,
};

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  container: { gap: space.md },
  instruction: { fontSize: 17, color: colors.muted },
  promptRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: space.sm, marginBottom: space.sm },
  prompt: { fontSize: 30, fontWeight: '700', color: colors.text },
  choices: { gap: space.md },
});
