import { Animated, Pressable, StyleSheet, Text } from 'react-native';

import { usePressScale } from './motion';
import { space, useThemedStyles, type Palette } from './theme';

type Props = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  testID?: string;
  // Screen-reader label when it should say more than the visible text.
  a11yLabel?: string;
  // Secondary: outlined, for the less likely of two choices.
  variant?: 'primary' | 'secondary';
};

export function Button({ label, onPress, disabled = false, testID, a11yLabel, variant = 'primary' }: Props) {
  const styles = useThemedStyles(makeStyles);
  const press = usePressScale();
  return (
    <Animated.View style={{ transform: [{ scale: press.scale }] }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={a11yLabel ?? label}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
        onPressIn={press.onPressIn}
        onPressOut={press.onPressOut}
        testID={testID}
        style={({ pressed }) => [
          styles.button,
          variant === 'secondary' && styles.secondary,
          disabled && styles.disabled,
          pressed && styles.pressed,
        ]}
      >
        <Text style={[styles.label, variant === 'secondary' && styles.secondaryLabel]}>{label}</Text>
      </Pressable>
    </Animated.View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  button: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
    alignItems: 'center',
  },
  secondary: { backgroundColor: colors.background, borderWidth: 2, borderColor: colors.primary },
  disabled: { opacity: 0.4 },
  pressed: { opacity: 0.8 },
  label: { color: colors.primaryText, fontSize: 18, fontWeight: '700' },
  secondaryLabel: { color: colors.primary },
});
