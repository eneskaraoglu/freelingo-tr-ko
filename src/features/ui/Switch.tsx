import { Pressable, StyleSheet, Text, View } from 'react-native';

import { space, useThemedStyles, type Palette } from './theme';

// An on/off row. The state is spoken and shown as text, not only colour.
export function Switch({ label, value, onChange }: { label: string; value: boolean; onChange: (value: boolean) => void }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      style={styles.row}
    >
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.track, value && styles.trackOn]}>
        <Text style={[styles.state, value && styles.stateOn]}>{value ? 'Açık' : 'Kapalı'}</Text>
      </View>
    </Pressable>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: space.sm, gap: space.md },
  label: { fontSize: 17, color: colors.text, flex: 1 },
  track: { borderRadius: 16, borderWidth: 2, borderColor: colors.border, paddingVertical: space.xs, paddingHorizontal: space.md },
  trackOn: { borderColor: colors.primary, backgroundColor: colors.selected },
  state: { fontSize: 15, color: colors.muted, fontWeight: '600' },
  stateOn: { color: colors.primary },
});
