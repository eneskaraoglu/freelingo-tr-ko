import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { PracticeScope } from '../../core/review/practiceQueue';
import { t } from '../../i18n';
import { ChoiceCard } from '../ui/ChoiceCard';
import { space, useThemedStyles, type Palette } from '../ui/theme';
import type { PracticeParams } from './PracticeScreen';

// "Ünite seç" (SPEC §5.5): sections fold like the path, the first open by
// default; each shows "the whole section" and its units with learned words.
export function UnitPicker({ scopes, onPick }: { scopes: PracticeScope[]; onPick: (params: PracticeParams) => void }) {
  const styles = useThemedStyles(makeStyles);
  const [toggled, setToggled] = useState<ReadonlyMap<string, boolean>>(new Map());
  const isOpen = (sectionId: string, index: number) => toggled.get(sectionId) ?? index === 0;

  return (
    <View style={styles.list}>
      {scopes.map((scope, index) => {
        const open = isOpen(scope.section.id, index);
        return (
          <View key={scope.section.id} style={styles.section}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.path.sectionToggleA11y(scope.section.title, open)}
              accessibilityState={{ expanded: open }}
              onPress={() => setToggled((m) => new Map(m).set(scope.section.id, !open))}
              style={styles.sectionHeader}
            >
              <Text style={styles.sectionTitle}>{scope.section.title}</Text>
              <Text style={styles.link}>{open ? `▾ ${t.path.sectionHide}` : `▸ ${t.path.sectionShow}`}</Text>
            </Pressable>
            {open && (
              <View style={styles.units}>
                <ChoiceCard
                  title={t.review.wholeSection(scope.itemIds.length)}
                  onPress={() => onPick({ mode: 'section', scopeId: scope.section.id })}
                />
                {scope.units.map(({ unit, itemIds }) => (
                  <ChoiceCard
                    key={unit.id}
                    title={t.review.unitRow(unit.title, itemIds.length)}
                    onPress={() => onPick({ mode: 'unit', scopeId: unit.id })}
                  />
                ))}
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  list: { gap: space.md },
  section: { gap: space.sm },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  sectionTitle: { fontSize: 20, fontWeight: '700', color: colors.text, flexShrink: 1 },
  link: { fontSize: 16, fontWeight: '600', color: colors.primary },
  units: { gap: space.sm },
});
