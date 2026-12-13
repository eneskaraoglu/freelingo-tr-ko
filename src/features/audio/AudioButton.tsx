import { Pressable, StyleSheet, Text } from 'react-native';

import { space, useThemedStyles, type Palette } from '../ui/theme';
import { speakEnglish } from './speech';

// Small "play" button that speaks an English text.
export function AudioButton({ text, label, rate = 1 }: { text: string; label: string; rate?: number }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => speakEnglish(text, rate)}
      hitSlop={8}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <Text style={styles.icon}>🔊</Text>
    </Pressable>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  button: { padding: space.xs },
  pressed: { opacity: 0.6 },
  icon: { fontSize: 20, color: colors.primary },
});
