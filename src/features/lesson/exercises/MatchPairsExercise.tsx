import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { CourseExercise } from '../../../core/content/buildCourse';
import { emptyMatch, gradeMatchPairs, isMatchComplete, tapMatch, type Side } from '../../../core/grading/matchPairs';
import { seededShuffle } from '../../../core/shuffle';
import { t } from '../../../i18n';
import { useSpeakTarget } from '../../audio/useSpeakTarget';
import { space, useThemedStyles, type Palette } from '../../ui/theme';
import type { ExerciseDefinition, ExerciseProps } from './registry';

type MatchPairs = Extract<CourseExercise, { type: 'matchPairs' }>;
type Answer = { mismatched: string[] };

// Two shuffled columns; tap one word on each side to pair them. The answer
// becomes available (Check enabled) once every pair is matched. A target
// word is spoken when tapped (SPEC §8.4).
function MatchPairsExercise({ exercise, onAnswer, locked }: ExerciseProps<MatchPairs, Answer>) {
  const styles = useThemedStyles(makeStyles);
  const say = useSpeakTarget();
  const [state, setState] = useState(emptyMatch);
  const targets = seededShuffle(exercise.pairs, `${exercise.id}:target`);
  const sources = seededShuffle(exercise.pairs, `${exercise.id}:source`);

  useEffect(() => {
    onAnswer(isMatchComplete(exercise, state) ? { mismatched: [...state.mismatched] } : null);
  }, [state, exercise, onAnswer]);

  const tile = (side: Side, itemId: string, text: string) => {
    const matched = state.matched.has(itemId);
    const selected = (side === 'target' ? state.selectedTarget : state.selectedSource) === itemId;
    const justWrong = state.lastMismatch?.[side] === itemId;
    return (
      <Pressable
        key={`${side}-${itemId}`}
        accessibilityRole="button"
        accessibilityLabel={matched ? `${text}, ${t.lesson.matched}` : text}
        accessibilityState={{ disabled: matched || locked, selected }}
        disabled={matched || locked}
        onPress={() => {
          setState((s) => tapMatch(s, { side, itemId }));
          if (side === 'target') say(text);
        }}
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
        <View style={styles.column}>{targets.map((p) => tile('target', p.itemId, p.target))}</View>
        <View style={styles.column}>{sources.map((p) => tile('source', p.itemId, p.source))}</View>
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
