import { StyleSheet, Text, View } from 'react-native';

import { t } from '../../i18n';
import { Button } from '../ui/Button';
import { Screen } from '../ui/Screen';
import { space, useThemedStyles, type Palette } from '../ui/theme';

// Onboarding step 1 (SPEC §8.2).
export function WelcomeScreen({ onStart }: { onStart: () => void }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Screen>
    <View style={styles.container}>
      <View style={styles.texts}>
        <Text accessibilityRole="header" style={styles.title}>
          {t.appName}
        </Text>
        <Text style={styles.tagline}>{t.welcome.tagline}</Text>
        <Text style={styles.body}>{t.welcome.body}</Text>
      </View>
      <Button label={t.welcome.start} onPress={onStart} />
    </View>
    </Screen>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'space-between',
    padding: space.lg,
    paddingTop: space.xl * 3,
    backgroundColor: colors.background,
  },
  texts: { alignItems: 'center', gap: space.sm },
  title: { fontSize: 32, fontWeight: '700', color: colors.text },
  tagline: { fontSize: 20, color: colors.text },
  body: { fontSize: 16, color: colors.muted, textAlign: 'center', marginTop: space.md },
});
