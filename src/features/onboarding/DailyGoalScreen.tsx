import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { DailyGoal } from '../../core/types';
import { t } from '../../i18n';
import { Button } from '../ui/Button';
import { ChoiceCard } from '../ui/ChoiceCard';
import { Screen } from '../ui/Screen';
import { space, useThemedStyles, type Palette } from '../ui/theme';

const GOALS: DailyGoal[] = [1, 2, 3];

// Onboarding step 3 (SPEC §7.3, §8.2). Default goal is 1.
export function DailyGoalScreen({ onDone }: { onDone: (goal: DailyGoal) => void }) {
  const styles = useThemedStyles(makeStyles);
  const [goal, setGoal] = useState<DailyGoal>(1);

  return (
    <Screen>
    <View style={styles.container}>
      <View style={styles.top}>
        <Text accessibilityRole="header" style={styles.title}>
          {t.dailyGoal.title}
        </Text>
        <Text style={styles.hint}>{t.dailyGoal.hint}</Text>
        <View accessibilityRole="radiogroup" style={styles.options}>
          {GOALS.map((n) => (
            <ChoiceCard
              key={n}
              role="radio"
              title={t.dailyGoal.option(n)}
              hint={t.dailyGoal.minutes(n)}
              selected={goal === n}
              onPress={() => setGoal(n)}
            />
          ))}
        </View>
      </View>
      <Button label={t.dailyGoal.continue} onPress={() => onDone(goal)} />
    </View>
    </Screen>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  container: { flex: 1, justifyContent: 'space-between', padding: space.lg, backgroundColor: colors.background },
  top: { gap: space.md },
  title: { fontSize: 24, fontWeight: '700', color: colors.text },
  hint: { fontSize: 15, color: colors.muted },
  options: { gap: space.md, marginTop: space.sm },
});
