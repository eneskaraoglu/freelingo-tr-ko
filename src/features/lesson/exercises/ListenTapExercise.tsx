import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useProfile } from '../../../app/AppContext';
import type { CourseExercise } from '../../../core/content/buildCourse';
import { gradeTiles, tileWords } from '../../../core/grading/tiles';
import { seededShuffle } from '../../../core/shuffle';
import { speechRate } from '../../../core/voice';
import { speakTarget } from '../../audio/speech';
import { t } from '../../../i18n';
import { Button } from '../../ui/Button';
import { space, useThemedStyles, type Palette } from '../../ui/theme';
import type { ExerciseDefinition, ExerciseProps } from './registry';
import { TileBuilder } from './TileBuilder';

type ListenTap = Extract<CourseExercise, { type: 'listenTap' }>;
type Answer = { words: string[] };

// Hear a target-language sentence (on-device speech) and build it from tiles.
function ListenTapExercise({ exercise, onAnswer, locked, onCantListen, outcome }: ExerciseProps<ListenTap, Answer>) {
  const styles = useThemedStyles(makeStyles);
  const { speechRate: setting } = useProfile();
  const tiles = seededShuffle([...tileWords(exercise.answer), ...exercise.distractors], exercise.id);
  const [placed, setPlaced] = useState<number[]>([]);
  const play = (slow: boolean) => speakTarget(exercise.answer, speechRate(setting, slow));

  useEffect(() => {
    play(false);
    // Play once when the exercise opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exercise.id]);

  return (
    <View style={styles.container}>
      <Text accessibilityRole="header" style={styles.instruction}>
        {t.lesson.listenTap}
      </Text>
      <View style={styles.players}>
        <Button label={`🔊 ${t.lesson.listen}`} a11yLabel={t.lesson.listenA11y} onPress={() => play(false)} />
        {exercise.slowAudio && <Button label={`🐢 ${t.lesson.listenSlow}`} a11yLabel={t.lesson.listenSlow} onPress={() => play(true)} />}
      </View>
      <TileBuilder
        tiles={tiles}
        placed={placed}
        onChange={(next) => {
          setPlaced(next);
          onAnswer(next.length ? { words: next.map((i) => tiles[i]!) } : null);
        }}
        locked={locked}
        status={outcome ? (outcome.result === 'wrong' ? 'wrong' : 'correct') : null}
      />
      {!locked && onCantListen && (
        <Pressable accessibilityRole="button" accessibilityLabel={t.lesson.cantListen} onPress={onCantListen} hitSlop={8}>
          <Text style={styles.link}>{t.lesson.cantListen}</Text>
        </Pressable>
      )}
    </View>
  );
}

export const listenTap: ExerciseDefinition<ListenTap, Answer> = {
  Component: ListenTapExercise,
  grade: (exercise, answer, languages) => gradeTiles(exercise.answer, languages.target, answer.words, false),
};

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  container: { gap: space.md },
  instruction: { fontSize: 22, fontWeight: '700', color: colors.text },
  players: { flexDirection: 'row', gap: space.md, flexWrap: 'wrap' },
  link: { fontSize: 16, color: colors.primary, textAlign: 'center', marginTop: space.sm },
});
