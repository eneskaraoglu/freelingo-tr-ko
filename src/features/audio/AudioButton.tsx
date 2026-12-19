import { Pressable, StyleSheet, Text } from 'react-native';

import { space, useThemedStyles, type Palette } from '../ui/theme';
import { speakTarget } from './speech';
import { useSpeakTarget } from './useSpeakTarget';

// Small "play" button that speaks a target-language text, at the Settings
// speed unless `rate` is given.
export function AudioButton({ text, label, rate }: { text: string; label: string; rate?: number }) {
  const styles = useThemedStyles(makeStyles);
  const say = useSpeakTarget();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => (rate === undefined ? say(text) : speakTarget(text, rate))}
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
