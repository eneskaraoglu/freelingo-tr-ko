import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { CourseExercise } from '../../../core/content/buildCourse';
import { answerSide } from '../../../core/content/direction';
import { gradeTiles, tileWords } from '../../../core/grading/tiles';
import { seededShuffle } from '../../../core/shuffle';
import { t } from '../../../i18n';
import { space, useThemedStyles, type Palette } from '../../ui/theme';
import { PromptWithHints } from './PromptWithHints';
import type { ExerciseDefinition, ExerciseProps } from './registry';
import { TileBuilder } from './TileBuilder';

type WordBank = Extract<CourseExercise, { type: 'wordBank' }>;
type Answer = { words: string[]; usedHint: boolean };

function WordBankExercise({ exercise, onAnswer, locked, outcome }: ExerciseProps<WordBank, Answer>) {
  const styles = useThemedStyles(makeStyles);
  const tiles = seededShuffle([...tileWords(exercise.answer), ...exercise.distractors], exercise.id);
  const [placed, setPlaced] = useState<number[]>([]);
  const [usedHint, setUsedHint] = useState(false);

  const report = (next: number[], hinted: boolean) =>
    onAnswer(next.length ? { words: next.map((i) => tiles[i]!), usedHint: hinted } : null);

  return (
    <View style={styles.container}>
      <Text accessibilityRole="header" style={styles.instruction}>
        {t.lesson.translateSentence}
      </Text>
      <PromptWithHints
        prompt={exercise.prompt}
        direction={exercise.direction}
        itemIds={exercise.itemIds}
        locked={locked}
        onHint={() => {
          setUsedHint(true);
          report(placed, true);
        }}
      />
      <TileBuilder
        tiles={tiles}
        placed={placed}
        onChange={(next) => {
          setPlaced(next);
          report(next, usedHint);
        }}
        locked={locked}
        status={outcome ? (outcome.result === 'wrong' ? 'wrong' : 'correct') : null}
      />
    </View>
  );
}

export const wordBank: ExerciseDefinition<WordBank, Answer> = {
  Component: WordBankExercise,
  grade: (exercise, answer, languages) =>
    gradeTiles(exercise.answer, languages[answerSide(exercise.direction)], answer.words, answer.usedHint),
};

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  container: { gap: space.md },
  instruction: { fontSize: 17, color: colors.muted },
});
