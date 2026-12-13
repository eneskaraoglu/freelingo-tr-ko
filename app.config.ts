import type { ExpoConfig } from 'expo/config';

import langPair from './langpair.json';
import pkg from './package.json';

// Expo app config. Everything that differs between language pairs comes from
// langpair.json; `version` (shown to users) comes from package.json. The
// file is validated by src/config/langPair.ts in `npm run check` and when the
// app starts (Expo cannot load other TypeScript files from this config).
// Raise VERSION_CODE for every Google Play upload (docs/BUILD.md).
const VERSION_CODE = 1;

export default function appConfig(): ExpoConfig {
  return {
    name: langPair.appName,
    slug: langPair.slug,
    version: pkg.version,
    orientation: 'portrait',
    icon: './assets/icon.png',
    userInterfaceStyle: 'automatic',
    ios: {
      supportsTablet: true,
      bundleIdentifier: langPair.packageName,
    },
    android: {
      package: langPair.packageName,
      versionCode: VERSION_CODE,
      adaptiveIcon: {
        backgroundColor: langPair.brandColor,
        foregroundImage: './assets/android-icon-foreground.png',
        backgroundImage: './assets/android-icon-background.png',
        monochromeImage: './assets/android-icon-monochrome.png',
      },
      predictiveBackGestureEnabled: false,
      blockedPermissions: [
        'android.permission.SYSTEM_ALERT_WINDOW',
        'android.permission.READ_EXTERNAL_STORAGE',
        'android.permission.WRITE_EXTERNAL_STORAGE',
      ],
    },
    web: {
      favicon: './assets/favicon.png',
    },
    plugins: [
      'expo-sqlite',
      'expo-asset',
      [
        'expo-splash-screen',
        {
          image: './assets/splash-icon.png',
          imageWidth: 200,
          resizeMode: 'contain',
          backgroundColor: langPair.brandColor,
        },
      ],
      './plugins/withReleaseSigning',
      './plugins/withLongPathCmake',
      [
        'expo-audio',
        {
          microphonePermission: false,
          recordAudioAndroid: false,
          enableBackgroundPlayback: false,
        },
      ],
    ],
  };
}
