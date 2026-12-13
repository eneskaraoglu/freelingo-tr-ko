import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { useApp } from '../../app/AppContext';
import { t } from '../strings';
import { Button } from '../ui/Button';
import { Screen } from '../ui/Screen';
import { space, useThemedStyles, type Palette } from '../ui/theme';

// "Kaynaklar" (SPEC §8.12): the reference sheets of the course, in order.
export function SheetsScreen({ onOpen, onExit }: { onOpen: (sheetId: string) => void; onExit: () => void }) {
  const styles = useThemedStyles(makeStyles);
  const { course } = useApp();
  return (
    <Screen testID="sheets-screen">
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        <Text accessibilityRole="header" style={styles.title}>
          {t.sheets.title}
        </Text>
        <Text style={styles.muted}>{t.sheets.hint}</Text>
        {course.sheets.length === 0 && <Text style={styles.text}>{t.sheets.empty}</Text>}
        {course.sheets.map((sheet) => (
          <Pressable
            key={sheet.id}
            accessibilityRole="button"
            accessibilityLabel={t.sheets.openA11y(sheet.title)}
            onPress={() => onOpen(sheet.id)}
            style={({ pressed }) => [styles.card, pressed && styles.pressed]}
          >
            <Text style={styles.cardTitle}>{sheet.title}</Text>
            <Text style={styles.muted}>{t.sheets.rows(sheet.groups.reduce((n, g) => n + g.rows.length, 0))}</Text>
          </Pressable>
        ))}
        <Button label={t.lesson.back} onPress={onExit} variant="secondary" />
      </ScrollView>
    </Screen>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: space.lg, gap: space.md },
  title: { fontSize: 28, fontWeight: '700', color: colors.text },
  text: { fontSize: 17, color: colors.text },
  muted: { fontSize: 15, color: colors.muted },
  card: { gap: space.xs, padding: space.md, borderRadius: 12, borderWidth: 2, borderColor: colors.border, backgroundColor: colors.background },
  pressed: { opacity: 0.8 },
  cardTitle: { fontSize: 20, fontWeight: '700', color: colors.text },
});
