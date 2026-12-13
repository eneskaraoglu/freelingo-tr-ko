import { Pressable, StyleSheet, Text, View } from 'react-native';

import { addReminderMinutes } from '../../core/reminders';
import { t } from '../strings';
import { space, useThemedStyles, type Palette } from '../ui/theme';

// Reminder time in 30-minute steps; avoids a native time-picker dependency.
export function TimeStepper({ value, onChange }: { value: string; onChange: (time: string) => void }) {
  const styles = useThemedStyles(makeStyles);
  const step = (label: string, symbol: string, minutes: number) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => onChange(addReminderMinutes(value, minutes))}
      hitSlop={8}
      style={styles.button}
    >
      <Text style={styles.symbol}>{symbol}</Text>
    </Pressable>
  );
  return (
    <View style={styles.row}>
      {step(t.reminders.earlier, '−', -30)}
      <Text style={styles.time}>{value}</Text>
      {step(t.reminders.later, '+', 30)}
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.lg },
  button: { borderWidth: 2, borderColor: colors.border, borderRadius: 24, width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  symbol: { fontSize: 24, color: colors.text },
  time: { fontSize: 28, fontWeight: '700', color: colors.text, minWidth: 90, textAlign: 'center' },
});
