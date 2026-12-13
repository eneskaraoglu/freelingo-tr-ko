import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useProfile } from '../../../app/AppContext';
import type { CourseExercise } from '../../../core/content/buildCourse';
import { speechRate } from '../../../core/voice';
import { speakEnglish } from '../../audio/speech';
import { t } from '../../../i18n';
import { Button } from '../../ui/Button';
import { space, useThemedStyles, type Palette } from '../../ui/theme';
import type { ExerciseDefinition, ExerciseProps } from './registry';

type Speak = Extract<CourseExercise, { type: 'speak' }>;
type Answer = 'good' | 'retry';

// Say the sentence aloud, then hear the model and rate yourself (SPEC §6.9).
// No microphone: nothing is recorded or sent anywhere.
function SpeakExercise({ exercise, onSelfCheck, locked, onCantSpeak }: ExerciseProps<Speak, Answer>) {
  const styles = useThemedStyles(makeStyles);
  const { speechRate: setting } = useProfile();
  const [heard, setHeard] = useState(false);
  const listen = () => {
    speakEnglish(exercise.text, speechRate(setting, false));
    setHeard(true);
  };

  return (
    <View style={styles.container}>
      <Text accessibilityRole="header" style={styles.instruction}>
        {t.lesson.speak}
      </Text>
      <Text style={styles.hint}>{t.lesson.speakHint}</Text>
      <Text style={styles.sentence}>{exercise.text}</Text>
      {exercise.translation ? <Text style={styles.translation}>{exercise.translation}</Text> : null}
      <Button label={`🔊 ${t.lesson.listenModel}`} a11yLabel={t.lesson.listenModel} onPress={listen} />
      {heard && !locked && (
        <View style={styles.ratings}>
          <Button label={`✓ ${t.lesson.saidRight}`} a11yLabel={t.lesson.saidRight} onPress={() => onSelfCheck?.('good')} />
          <Button label={t.lesson.tryAgain} onPress={() => onSelfCheck?.('retry')} variant="secondary" />
        </View>
      )}
      {!locked && onCantSpeak && (
        <Pressable accessibilityRole="button" accessibilityLabel={t.lesson.cantSpeak} onPress={onCantSpeak} hitSlop={8}>
          <Text style={styles.link}>{t.lesson.cantSpeak}</Text>
        </Pressable>
      )}
    </View>
  );
}

export const speak: ExerciseDefinition<Speak, Answer> = {
  Component: SpeakExercise,
  checksItself: true,
  grade: (_exercise, answer) => ({ result: answer === 'good' ? 'correct' : 'wrong', usedHint: false, selfCheck: answer }),
};

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  container: { gap: space.md },
  instruction: { fontSize: 22, fontWeight: '700', color: colors.text },
  hint: { fontSize: 16, color: colors.muted },
  sentence: { fontSize: 28, fontWeight: '700', color: colors.text },
  translation: { fontSize: 18, color: colors.muted },
  ratings: { gap: space.sm },
  link: { fontSize: 16, color: colors.primary, textAlign: 'center', marginTop: space.sm },
});
