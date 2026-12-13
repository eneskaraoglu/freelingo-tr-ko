import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { CourseExercise } from '../../../core/content/buildCourse';
import { emptyMatch, gradeMatchPairs, isMatchComplete, tapMatch, type Side } from '../../../core/grading/matchPairs';
import { seededShuffle } from '../../../core/shuffle';
import { t } from '../../../i18n';
import { space, useThemedStyles, type Palette } from '../../ui/theme';
import type { ExerciseDefinition, ExerciseProps } from './registry';

type MatchPairs = Extract<CourseExercise, { type: 'matchPairs' }>;
type Answer = { mismatched: string[] };

// Two shuffled columns; tap one word on each side to pair them. The answer
// becomes available (Check enabled) once every pair is matched.
function MatchPairsExercise({ exercise, onAnswer, locked }: ExerciseProps<MatchPairs, Answer>) {
  const styles = useThemedStyles(makeStyles);
  const [state, setState] = useState(emptyMatch);
  const en = seededShuffle(exercise.pairs, `${exercise.id}:en`);
  const tr = seededShuffle(exercise.pairs, `${exercise.id}:tr`);

  useEffect(() => {
    onAnswer(isMatchComplete(exercise, state) ? { mismatched: [...state.mismatched] } : null);
  }, [state, exercise, onAnswer]);

  const tile = (side: Side, itemId: string, text: string) => {
    const matched = state.matched.has(itemId);
    const selected = (side === 'en' ? state.selectedEn : state.selectedTr) === itemId;
    const justWrong = state.lastMismatch?.[side] === itemId;
    return (
      <Pressable
        key={`${side}-${itemId}`}
        accessibilityRole="button"
        accessibilityLabel={matched ? `${text}, ${t.lesson.matched}` : text}
        accessibilityState={{ disabled: matched || locked, selected }}
        disabled={matched || locked}
        onPress={() => setState((s) => tapMatch(s, { side, itemId }))}
        style={[
          styles.tile,
          selected && styles.selected,
          matched && styles.matched,
          justWrong && styles.wrong,
        ]}
      >
        <Text style={[styles.tileText, matched && styles.matchedText]}>
          {matched ? `✓ ${text}` : justWrong ? `✗ ${text}` : text}
        </Text>
      </Pressable>
    );
  };

  return (
    <View style={styles.container}>
      <Text accessibilityRole="header" style={styles.instruction}>
        {t.lesson.matchPairs}
      </Text>
      <View style={styles.columns}>
        <View style={styles.column}>{en.map((p) => tile('en', p.itemId, p.en))}</View>
        <View style={styles.column}>{tr.map((p) => tile('tr', p.itemId, p.tr))}</View>
      </View>
    </View>
  );
}

export const matchPairs: ExerciseDefinition<MatchPairs, Answer> = {
  Component: MatchPairsExercise,
  grade: gradeMatchPairs,
};

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  container: { gap: space.md },
  instruction: { fontSize: 22, fontWeight: '700', color: colors.text },
  columns: { flexDirection: 'row', gap: space.md },
  column: { flex: 1, gap: space.md },
  tile: {
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: 12,
    paddingVertical: space.md,
    paddingHorizontal: space.sm,
    alignItems: 'center',
  },
  selected: { borderColor: colors.primary, backgroundColor: colors.selected },
  matched: { borderColor: colors.correct, opacity: 0.6 },
  wrong: { borderColor: colors.wrong },
  tileText: { fontSize: 17, color: colors.text },
  matchedText: { color: colors.correct },
});
