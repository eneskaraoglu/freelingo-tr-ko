import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useProfile } from '../../../app/AppContext';
import type { CourseExercise } from '../../../core/content/buildCourse';
import { gradeReading } from '../../../core/grading/reading';
import { seededShuffle } from '../../../core/shuffle';
import { speechRate } from '../../../core/voice';
import { speakEnglish } from '../../audio/speech';
import { t } from '../../../i18n';
import { Button } from '../../ui/Button';
import { choiceStatus } from '../../../core/choiceStatus';
import { ChoiceCard } from '../../ui/ChoiceCard';
import { space, useThemedStyles, type Palette } from '../../ui/theme';
import type { ExerciseDefinition, ExerciseProps } from './registry';

type Reading = Extract<CourseExercise, { type: 'reading' }>;
type Answer = number[]; // chosen index per question

// Reading (SPEC §6.12): a short text (Turkish on request, read aloud on
// request) and comprehension questions. The answer is given once every
// question has a choice.
function ReadingExercise({ exercise, onAnswer, locked, outcome }: ExerciseProps<Reading, Answer>) {
  const styles = useThemedStyles(makeStyles);
  const { speechRate: setting } = useProfile();
  const [showTurkish, setShowTurkish] = useState(false);
  const [chosen, setChosen] = useState<(number | undefined)[]>(() => exercise.questions.map(() => undefined));
  const choose = (q: number, i: number) => {
    const next = chosen.map((c, k) => (k === q ? i : c));
    setChosen(next);
    onAnswer(next.every((c) => c !== undefined) ? (next as number[]) : null);
  };
  const hasTurkish = exercise.paragraphs.some((p) => p.translation);

  return (
    <View style={styles.container}>
      <Text style={styles.instruction}>{t.lesson.reading}</Text>
      <Text accessibilityRole="header" style={styles.title}>
        {exercise.title}
      </Text>
      {exercise.paragraphs.map((p, i) => (
        <View key={i} style={styles.paragraph}>
          <Text style={styles.text}>{p.text}</Text>
          {showTurkish && p.translation ? <Text style={styles.translation}>{p.translation}</Text> : null}
        </View>
      ))}
      <View style={styles.row}>
        <Button
          label={`🔊 ${t.lesson.readAloud}`}
          a11yLabel={t.lesson.readAloud}
          onPress={() => speakEnglish(exercise.paragraphs.map((p) => p.text).join(' '), speechRate(setting, false))}
        />
        {hasTurkish && (
          <Pressable accessibilityRole="button" onPress={() => setShowTurkish((v) => !v)} hitSlop={8}>
            <Text style={styles.link}>{showTurkish ? t.lesson.hideTranslation : t.lesson.showTranslation}</Text>
          </Pressable>
        )}
      </View>
      {exercise.questions.map((q, qi) => (
        <View key={qi} style={styles.question}>
          <Text style={styles.prompt}>{q.prompt}</Text>
          <View accessibilityRole="radiogroup" style={styles.choices}>
            {seededShuffle(
              q.choices.map((_, i) => i),
              `${exercise.id}.${qi}`,
            ).map((i) => (
              <ChoiceCard
                key={i}
                role="radio"
                title={q.choices[i]!}
                selected={chosen[qi] === i}
                disabled={locked}
                status={choiceStatus({ graded: !!outcome, value: i, chosen: chosen[qi] ?? null, correct: q.answerIndex })}
                onPress={() => choose(qi, i)}
              />
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

export const reading: ExerciseDefinition<Reading, Answer> = {
  Component: ReadingExercise,
  grade: gradeReading,
};

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  container: { gap: space.md },
  instruction: { fontSize: 17, color: colors.muted },
  title: { fontSize: 24, fontWeight: '700', color: colors.text },
  paragraph: { gap: space.xs },
  text: { fontSize: 19, lineHeight: 28, color: colors.text },
  translation: { fontSize: 16, lineHeight: 24, color: colors.muted },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, flexWrap: 'wrap' },
  link: { fontSize: 16, fontWeight: '600', color: colors.primary },
  question: { gap: space.sm, marginTop: space.sm },
  prompt: { fontSize: 18, fontWeight: '600', color: colors.text },
  choices: { gap: space.sm },
});
