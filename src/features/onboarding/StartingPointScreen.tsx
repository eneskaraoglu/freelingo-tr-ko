import { StyleSheet, Text, View } from 'react-native';

import type { StartingPoint } from '../../core/types';
import { t } from '../../i18n';
import { ChoiceCard } from '../ui/ChoiceCard';
import { Screen } from '../ui/Screen';
import { space, useThemedStyles, type Palette } from '../ui/theme';

// Onboarding step 2 (SPEC §4.3, §8.2). "Basics" starts at section 2, so it
// is only offered when the course has one.
export function StartingPointScreen({
  canStartLater,
  onChoose,
}: {
  canStartLater: boolean;
  onChoose: (choice: StartingPoint) => void;
}) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Screen>
    <View style={styles.container}>
      <Text accessibilityRole="header" style={styles.title}>
        {t.startingPoint.title}
      </Text>
      <View style={styles.options}>
        <ChoiceCard title={t.startingPoint.newTitle} hint={t.startingPoint.newHint} onPress={() => onChoose('new')} />
        {canStartLater && (
          <ChoiceCard
            title={t.startingPoint.basicsTitle}
            hint={t.startingPoint.basicsHint}
            onPress={() => onChoose('basics')}
          />
        )}
      </View>
    </View>
    </Screen>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  container: { flex: 1, padding: space.lg, gap: space.lg, backgroundColor: colors.background },
  title: { fontSize: 24, fontWeight: '700', color: colors.text },
  options: { gap: space.md },
});
