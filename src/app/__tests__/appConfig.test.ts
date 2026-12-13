import app from '../../../app.json';
import pkg from '../../../package.json';

// SPEC §8.10: "Sistem" follows the phone's light/dark setting. The native
// app only reports dark mode when the UI style is automatic, and on Android
// Expo needs expo-system-ui for that (with "light" every phone looks light).
describe('app config for the theme setting', () => {
  it('lets the system appearance through', () => {
    expect(app.expo.userInterfaceStyle).toBe('automatic');
  });

  it('includes expo-system-ui, which Android needs for it', () => {
    expect(Object.keys(pkg.dependencies)).toContain('expo-system-ui');
  });
});
