import { useSafeAreaInsets } from 'react-native-safe-area-context';

// Padding that keeps a screen clear of the status bar, notch and system
// navigation bar. Every screen root applies it.
export function useScreenInsets() {
  const insets = useSafeAreaInsets();
  return {
    paddingTop: insets.top,
    paddingBottom: insets.bottom,
    paddingLeft: insets.left,
    paddingRight: insets.right,
  };
}
