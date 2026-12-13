# Builds

Owner decision 2026-10-18: release builds are made **locally on the
developer PC** with Gradle (no Expo account). `eas.json` stays for a
possible switch to EAS later.

## Android package and version

`com.freelingo.app`. It cannot change after the first upload to Google
Play. `version` (shown to users) and `android.versionCode` (a whole number
Google Play requires to grow with every upload) are in `app.json`.

## Upload key (signing)

- The upload key is `D:\CODE-BASE\MOBIL\freelingo-signing\freelingo-upload.jks`
  (outside the repo), alias `freelingo-upload`. Its password is in
  `README-KEEP-SAFE.txt` in the same folder. **Back that folder up**
  (USB stick or password manager). Google Play App Signing holds the real
  app signing key; if the upload key is lost, Google can reset it
  (Play Console → Setup → App signing), but that takes time.
- Gradle reads the key from the user's `%USERPROFILE%\.gradle\gradle.properties`:
  `FREELINGO_UPLOAD_STORE_FILE`, `FREELINGO_UPLOAD_KEY_ALIAS`,
  `FREELINGO_UPLOAD_STORE_PASSWORD`, `FREELINGO_UPLOAD_KEY_PASSWORD`.
  Never commit either file.
- `plugins/withReleaseSigning.js` (an Expo config plugin) makes release
  builds use that key. Without the properties the release is left
  unsigned, which Google Play rejects; debug builds are unaffected.

## Building the AAB for Google Play

Needs JDK 17 and the Android SDK. `ANDROID_HOME` must be set in the shell
that runs prebuild (e.g. PowerShell: `$env:ANDROID_HOME =
"$env:LOCALAPPDATA\Android\Sdk"`); without it prebuild does not write
`android/local.properties` and the long-path CMake below is not used.

1. Raise `android.versionCode` in `app.json` (every upload; 1 for the first).
2. `npx expo prebuild --platform android --clean --no-install`
   (regenerates the gitignored `android/` folder from `app.json`).
   Prebuild rewrites the `android` / `ios` scripts in `package.json`;
   undo that with `git checkout package.json`.
3. `cd android` then `gradlew.bat bundleRelease` (first build 10–20
   minutes, later ones faster).

   **Windows long paths:** the native (C++) build creates file paths
   longer than 260 characters. It needs (a) Windows long paths on
   (`HKLM\SYSTEM\CurrentControlSet\Control\FileSystem\LongPathsEnabled` = 1,
   already set on the developer PC) and (b) CMake 3.31.6 from the SDK
   manager, whose ninja 1.12 supports long paths (the default CMake 3.22.1
   has ninja 1.10 and fails with "Filename longer than 260 characters").
   `plugins/withLongPathCmake.js` writes `cmake.dir` into
   `android/local.properties` on every prebuild when CMake 3.31.6 is
   installed (`sdkmanager "cmake;3.31.6"`) and `ANDROID_HOME` is set. A
   `subst` drive letter does not help (Gradle resolves the real path).
   After a failed build delete `android\app\.cxx` once.

   Permissions the app does not need (draw over other apps, external
   storage) are removed with `android.blockedPermissions` in `app.json`.

   Backup: `android:allowBackup="true"` (Expo default) lets Android Auto
   Backup copy the learner database to the user's Google backup (25 MB
   limit, roughly nightly, Wi-Fi, idle) and restore it on reinstall or a
   new phone – helpful, not guaranteed. The database uses SQLite's rollback
   journal (`PRAGMA journal_mode = DELETE` in `src/data/expoDb.ts`), so a
   backup never misses writes waiting in a `-wal` file.
4. The file to upload: `android/app/build/outputs/bundle/release/app-release.aab`.
   Copy it to `release/freelingo-<version>-<versionCode>.aab` (gitignored).

## Testing a release build on a phone

The AAB cannot be installed directly. For a phone test build a release APK
with the same key: `cd android` then `gradlew.bat assembleRelease`, and
install `android/app/build/outputs/apk/release/app-release.apk` with
`adb install -r`. `release-tests/phone-smoke.yaml` (Maestro, appId
`com.freelingo.app`) plays onboarding, lesson 1 and turns reminders on.
Check:

- Reminders: turn them on in Settings; a notification arrives at the set
  time (not testable in Expo Go).
- Finish a lesson; XP, streak and review schedule survive a restart.
- Install the next build over this one (`adb install -r`): progress stays.
