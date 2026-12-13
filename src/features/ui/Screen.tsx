import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useScreenInsets } from './insets';
import { useThemedStyles, type Palette } from './theme';

// Root of every screen: fills the window and keeps content clear of the
// status bar and the system navigation bar.
export function Screen({ children, testID = 'screen' }: { children: ReactNode; testID?: string }) {
  const styles = useThemedStyles(makeStyles);
  const insets = useScreenInsets();
  return (
    <View testID={testID} style={[styles.screen, insets]}>
      {children}
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
});
