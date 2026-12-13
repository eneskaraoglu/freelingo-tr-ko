import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import type { ChoiceStatus } from '../../core/choiceStatus';
import { t } from '../../i18n';
import { usePressScale, useStatusMotion } from './motion';
import { space, useThemedStyles, type Palette, useTheme } from './theme';

type Props = {
  title: string;
  hint?: string;
  onPress: () => void;
  // "radio" for one-of-many choices that stay on screen; "button" for a
  // choice that moves on straight away.
  role?: 'radio' | 'button';
  selected?: boolean;
  disabled?: boolean;
  // After Check (SPEC §6.5): marked with an icon, a word for screen readers
  // and a colour, never colour alone (§8.9).
  status?: ChoiceStatus;
};

export function ChoiceCard({ title, hint, onPress, role = 'button', selected = false, disabled = false, status = null }: Props) {
  const styles = useThemedStyles(makeStyles);
  const colors = useTheme();
  const press = usePressScale();
  const motion = useStatusMotion(status);
  const statusWord = status === 'correct' ? t.lesson.choiceCorrect : status === 'wrong' ? t.lesson.choiceWrong : null;
  const label = [title, hint, statusWord].filter(Boolean).join(', ');
  return (
    <Animated.View style={{ transform: [{ scale: Animated.multiply(press.scale, motion.scale) }, { translateX: motion.translateX }] }}>
      <Pressable
        accessibilityRole={role}
        accessibilityLabel={label}
        accessibilityState={role === 'radio' ? { checked: selected, disabled } : { disabled }}
        disabled={disabled}
        onPress={onPress}
        onPressIn={press.onPressIn}
        onPressOut={press.onPressOut}
        style={({ pressed }) => [
          styles.card,
          selected && styles.selected,
          status === 'correct' && styles.correct,
          status === 'wrong' && styles.wrong,
          pressed && styles.pressed,
        ]}
      >
        <View style={styles.row}>
          {status ? (
            <Text style={[styles.mark, { color: status === 'correct' ? colors.correct : colors.wrong }]}>
              {status === 'correct' ? '✓' : '✗'}
            </Text>
          ) : (
            role === 'radio' && <View style={[styles.dot, selected && styles.dotSelected]} />
          )}
          <View style={styles.texts}>
            <Text style={styles.title}>{title}</Text>
            {hint ? <Text style={styles.hint}>{hint}</Text> : null}
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  card: {
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: 12,
    padding: space.md,
    backgroundColor: colors.background,
  },
  selected: { borderColor: colors.primary, backgroundColor: colors.selected },
  correct: { borderColor: colors.correct, backgroundColor: colors.background },
  wrong: { borderColor: colors.wrong, backgroundColor: colors.background },
  pressed: { opacity: 0.8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  dot: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: colors.border },
  dotSelected: { borderColor: colors.primary, borderWidth: 6 },
  mark: { width: 20, fontSize: 20, fontWeight: '700', textAlign: 'center' },
  texts: { flex: 1, gap: space.xs },
  title: { fontSize: 18, fontWeight: '600', color: colors.text },
  hint: { fontSize: 15, color: colors.muted },
});
