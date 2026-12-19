import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import type { ChoiceStatus } from '../../../core/choiceStatus';
import { t } from '../../../i18n';
import { usePressScale, useStatusMotion } from '../../ui/motion';
import { space, useThemedStyles, type Palette, useTheme } from '../../ui/theme';

// Shared by wordBank and listenTap: an answer line of placed tiles and a
// bank of remaining ones. `placed` holds indexes into `tiles`. After Check
// the answer line is marked right or wrong (SPEC §6.5). `onAdd` gets the
// word of a tile moved to the answer line (wordBank speaks target ones).
export function TileBuilder({
  tiles,
  placed,
  onChange,
  onAdd,
  locked,
  status = null,
}: {
  tiles: readonly string[];
  placed: readonly number[];
  onChange: (placed: number[]) => void;
  onAdd?: (word: string) => void;
  locked: boolean;
  status?: ChoiceStatus;
}) {
  const styles = useThemedStyles(makeStyles);
  const colors = useTheme();
  const motion = useStatusMotion(status);
  const inBank = tiles.map((_, i) => i).filter((i) => !placed.includes(i));
  const statusWord = status === 'correct' ? t.lesson.choiceCorrect : status === 'wrong' ? t.lesson.choiceWrong : null;

  return (
    <View style={styles.container}>
      <Animated.View
        accessibilityLabel={statusWord ? `${t.lesson.answerLine}, ${statusWord}` : t.lesson.answerLine}
        style={[
          styles.answerLine,
          status === 'correct' && { borderBottomColor: colors.correct },
          status === 'wrong' && { borderBottomColor: colors.wrong },
          { transform: [{ scale: motion.scale }, { translateX: motion.translateX }] },
        ]}
      >
        {placed.map((i) => (
          <Tile key={i} text={tiles[i]!} label={`${tiles[i]}, ${t.lesson.remove}`} disabled={locked} onPress={() => onChange(placed.filter((p) => p !== i))} />
        ))}
        {status && (
          <Text style={[styles.mark, { color: status === 'correct' ? colors.correct : colors.wrong }]}>
            {status === 'correct' ? '✓' : '✗'}
          </Text>
        )}
      </Animated.View>
      <View style={styles.bank}>
        {inBank.map((i) => (
          <Tile key={i} text={tiles[i]!} label={`${tiles[i]}, ${t.lesson.add}`} disabled={locked} onPress={() => {
            onChange([...placed, i]);
            onAdd?.(tiles[i]!);
          }} />
        ))}
      </View>
    </View>
  );
}

function Tile({ text, label, disabled, onPress }: { text: string; label: string; disabled: boolean; onPress: () => void }) {
  const styles = useThemedStyles(makeStyles);
  const press = usePressScale();
  return (
    <Animated.View style={{ transform: [{ scale: press.scale }] }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
        onPressIn={press.onPressIn}
        onPressOut={press.onPressOut}
        style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
      >
        <Text style={styles.tileText}>{text}</Text>
      </Pressable>
    </Animated.View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  container: { gap: space.lg },
  answerLine: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: space.sm,
    minHeight: 56,
    paddingBottom: space.sm,
    borderBottomWidth: 2,
    borderBottomColor: colors.border,
  },
  bank: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  tile: {
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: 10,
    paddingVertical: space.sm,
    paddingHorizontal: space.md,
    backgroundColor: colors.background,
  },
  pressed: { opacity: 0.7 },
  tileText: { fontSize: 18, color: colors.text },
  mark: { fontSize: 22, fontWeight: '700', paddingHorizontal: space.xs },
});
