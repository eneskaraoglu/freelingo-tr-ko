import appConfig from '../../../app.config';
import langPair from '../../../langpair.json';
import pkg from '../../../package.json';

const app = appConfig();

// The app's identity comes from langpair.json, so a new language pair only
// edits that file (README "Deriving a new language pair").
describe('app identity from langpair.json', () => {
  it('uses the pair name, slug and package name', () => {
    expect(app.name).toBe(langPair.appName);
    expect(app.slug).toBe(langPair.slug);
    expect(app.android?.package).toBe(langPair.packageName);
    expect(app.ios?.bundleIdentifier).toBe(langPair.packageName);
  });

  it('starts at version 1.0.0, versionCode 1, with the version from package.json', () => {
    expect(app.version).toBe(pkg.version);
    expect(pkg.version).toBe('1.0.0');
    expect(app.android?.versionCode).toBe(1);
  });

  it('names the npm package after the pair', () => {
    expect(pkg.name).toBe(langPair.slug);
  });

  it('uses the brand color for the adaptive icon and the splash screen', () => {
    expect(app.android?.adaptiveIcon?.backgroundColor).toBe(langPair.brandColor);
    const splash = app.plugins?.find((p) => Array.isArray(p) && p[0] === 'expo-splash-screen');
    expect(splash).toEqual(['expo-splash-screen', expect.objectContaining({ backgroundColor: langPair.brandColor })]);
  });

  it('keeps nothing of the tr -> en app identity', () => {
    const text = JSON.stringify(app);
    expect(text).not.toContain('com.freelingo.app');
    expect(text).not.toContain('codeek-lang');
  });
});

describe('build settings kept from the reference app', () => {
  it('signs release builds and shortens CMake paths on Windows', () => {
    expect(app.plugins).toContain('./plugins/withReleaseSigning');
    expect(app.plugins).toContain('./plugins/withLongPathCmake');
  });

  it('asks for no microphone and blocks the storage and overlay permissions', () => {
    const audio = app.plugins?.find((p) => Array.isArray(p) && p[0] === 'expo-audio');
    expect(audio).toEqual(['expo-audio', expect.objectContaining({ microphonePermission: false, recordAudioAndroid: false })]);
    expect(app.android?.blockedPermissions).toEqual(
      expect.arrayContaining([
        'android.permission.SYSTEM_ALERT_WINDOW',
        'android.permission.READ_EXTERNAL_STORAGE',
        'android.permission.WRITE_EXTERNAL_STORAGE',
      ]),
    );
  });
});

// SPEC §8.10: "Sistem" follows the phone's light/dark setting. The native
// app only reports dark mode when the UI style is automatic, and on Android
// Expo needs expo-system-ui for that (with "light" every phone looks light).
describe('app config for the theme setting', () => {
  it('lets the system appearance through', () => {
    expect(app.userInterfaceStyle).toBe('automatic');
  });

  it('includes expo-system-ui, which Android needs for it', () => {
    expect(Object.keys(pkg.dependencies)).toContain('expo-system-ui');
  });
});
