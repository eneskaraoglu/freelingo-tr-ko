import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { useApp } from '../../app/AppContext';
import { AudioButton } from '../audio/AudioButton';
import { t } from '../strings';
import { Markdown } from '../ui/Markdown';
import { Screen } from '../ui/Screen';
import { space, useThemedStyles, type Palette } from '../ui/theme';

// Unit guidebook (SPEC §8.7): goal, grammar notes, word list. Read-only.
export function GuidebookScreen({ unitId }: { unitId: string }) {
  const styles = useThemedStyles(makeStyles);
  const { course } = useApp();
  const unit = course.units.find((u) => u.id === unitId);
  if (!unit) return null;

  const itemIds = course.lessons.filter((l) => l.unitId === unitId).flatMap((l) => l.newItemIds);
  const items = itemIds.map((id) => course.items.get(id)).filter((i) => i !== undefined);

  return (
    <Screen testID="guidebook-screen">
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text accessibilityRole="header" style={styles.title}>
        {unit.title}
      </Text>
      <Text style={styles.canDo}>{unit.canDo}</Text>

      <Markdown source={unit.guidebook} />

      <Text accessibilityRole="header" style={styles.heading}>
        {t.guidebook.words}
      </Text>
      <View style={styles.words}>
        {items.map((item) => (
          <View key={item.id} style={styles.wordRow}>
            <AudioButton text={item.text} label={t.guidebook.play(item.text)} />
            <Text style={[styles.word, styles.wordText]}>{item.text}</Text>
            <Text style={styles.translation}>{item.translations.join(', ')}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
    </Screen>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: space.lg, gap: space.md },
  title: { fontSize: 26, fontWeight: '700', color: colors.text },
  canDo: { fontSize: 17, color: colors.muted },
  heading: { fontSize: 20, fontWeight: '700', color: colors.text, marginTop: space.sm },
  words: { gap: space.sm },
  wordRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  wordText: { flex: 1 },
  word: { fontSize: 17, fontWeight: '600', color: colors.text },
  translation: { fontSize: 17, color: colors.muted, flexShrink: 1, textAlign: 'right' },
});
