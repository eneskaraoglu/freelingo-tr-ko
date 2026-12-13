import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useProfile } from '../../../app/AppContext';
import type { CourseExercise } from '../../../core/content/buildCourse';
import { gradeDialogue } from '../../../core/grading/dialogue';
import { seededShuffle } from '../../../core/shuffle';
import { speechRate } from '../../../core/voice';
import { speakEnglish } from '../../audio/speech';
import { t } from '../../../i18n';
import { choiceStatus } from '../../../core/choiceStatus';
import { ChoiceCard } from '../../ui/ChoiceCard';
import { space, useThemedStyles, type Palette } from '../../ui/theme';
import type { ExerciseDefinition, ExerciseProps } from './registry';

type Dialogue = Extract<CourseExercise, { type: 'dialogue' }>;

// Dialogue (SPEC §6.11): read (or hear, by tapping a line) a short
// conversation and choose the next line. Answer = index into `choices`.
function DialogueExercise({ exercise, answer, onAnswer, locked, outcome }: ExerciseProps<Dialogue, number>) {
  const styles = useThemedStyles(makeStyles);
  const { speechRate: setting } = useProfile();
  const order = seededShuffle(
    exercise.choices.map((_, i) => i),
    exercise.id,
  );
  return (
    <View style={styles.container}>
      <Text accessibilityRole="header" style={styles.instruction}>
        {t.lesson.dialogue}
      </Text>
      <View style={styles.lines}>
        {exercise.lines.map((line, i) => (
          <Pressable
            key={i}
            accessibilityRole="button"
            accessibilityLabel={t.guidebook.play(line.text)}
            onPress={() => speakEnglish(line.text, speechRate(setting, false))}
            style={[styles.bubble, line.speaker === 'a' ? styles.left : styles.right]}
          >
            <Text style={styles.lineText}>
              {'🔊 '}
              <Text>{line.text}</Text>
            </Text>
            {line.translation ? <Text style={styles.translation}>{line.translation}</Text> : null}
          </Pressable>
        ))}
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
            onPress={() => onAnswer(i)}
          />
        ))}
      </View>
    </View>
  );
}

export const dialogue: ExerciseDefinition<Dialogue, number> = {
  Component: DialogueExercise,
  grade: gradeDialogue,
};

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  container: { gap: space.md },
  instruction: { fontSize: 17, color: colors.muted },
  lines: { gap: space.sm },
  bubble: { maxWidth: '85%', padding: space.md, borderRadius: 16, borderWidth: 1, borderColor: colors.border, gap: space.xs },
  left: { alignSelf: 'flex-start', backgroundColor: colors.background },
  right: { alignSelf: 'flex-end', backgroundColor: colors.selected },
  lineText: { fontSize: 18, color: colors.text },
  translation: { fontSize: 15, color: colors.muted },
  choices: { gap: space.md },
});
