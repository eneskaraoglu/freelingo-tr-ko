# Builds

Release builds are made **locally on the developer PC** with Gradle (no Expo
account), as in the `tr -> en` app. `eas.json` stays for a possible switch to
EAS later; it reads versions locally (`appVersionSource: local`).

## Android package and version

The package comes from `langpair.json` (`packageName`, here
`com.freelingo.tr.ko`). It cannot change after the first upload to Google
Play. `version` (shown to users) is the `version` in `package.json`;
`android.versionCode` (a whole number Google Play requires to grow with every
upload) is `VERSION_CODE` in `app.config.ts`. Both start at 1.0.0 / 1.

## Upload key (signing)

Every language pair has its **own** upload key; never reuse another pair's
key.

1. Create it once, outside the repository, and back the folder up (USB stick
   or password manager):

   ```
   keytool -genkeypair -v -keystore <key folder>\freelingo-tr-ko-upload.jks -alias freelingo-tr-ko-upload -keyalg RSA -keysize 2048 -validity 10000
   ```

   Google Play App Signing holds the real app signing key; if the upload
   key is lost, Google can reset it (Play Console → Setup → App signing),
   but that takes time.
2. Tell Gradle where it is, in one of two ways (never commit either file;
   `.githooks/pre-commit` blocks them):
   - `keystore.properties` in the repo root: copy `keystore.properties.example`
     and fill in `storeFile` (absolute, or relative to the repo root),
     `keyAlias`, `storePassword`, `keyPassword`. It is gitignored.
   - or `%USERPROFILE%\.gradle\gradle.properties` with the prefix from
     `langpair.json` (`signingPropertyPrefix`):
     `FREELINGO_TR_KO_UPLOAD_STORE_FILE`, `FREELINGO_TR_KO_UPLOAD_KEY_ALIAS`,
     `FREELINGO_TR_KO_UPLOAD_STORE_PASSWORD`, `FREELINGO_TR_KO_UPLOAD_KEY_PASSWORD`.
     The prefix keeps the apps of different pairs on one machine apart.
3. `plugins/withReleaseSigning.js` (an Expo config plugin) makes release
   builds use the key, `keystore.properties` first. Without either, the
   release is left unsigned, which Google Play rejects; debug builds are
   unaffected. Check which key a build uses with
   `cd android` then `gradlew.bat :app:signingReport` (section "Variant: release").

## Building the AAB for Google Play

Needs JDK 17 and the Android SDK. `ANDROID_HOME` must be set in the shell
that runs prebuild (e.g. PowerShell: `$env:ANDROID_HOME =
"$env:LOCALAPPDATA\Android\Sdk"`); without it prebuild does not write
`android/local.properties` and the long-path CMake below is not used.

1. Raise `VERSION_CODE` in `app.config.ts` (every upload; 1 for the first)
   and, for visible changes, `version` in `package.json`.
2. `npx expo prebuild --platform android --clean --no-install`
   (regenerates the gitignored `android/` folder from `app.config.ts`).
   Prebuild rewrites the `android` / `ios` scripts in `package.json`;
   undo that with `git checkout package.json`.
3. `cd android` then `gradlew.bat bundleRelease` (first build 10–20
   minutes, later ones faster).

   **Windows long paths:** the native (C++) build creates file paths
   longer than 260 characters. It needs (a) Windows long paths on
   (`HKLM\SYSTEM\CurrentControlSet\Control\FileSystem\LongPathsEnabled` = 1)
   and (b) CMake 3.31.6 from the SDK manager, whose ninja 1.12 supports long
   paths (the default CMake 3.22.1 has ninja 1.10 and fails with "Filename
   longer than 260 characters"). `plugins/withLongPathCmake.js` writes
   `cmake.dir` into `android/local.properties` on every prebuild when CMake
   3.31.6 is installed (`sdkmanager "cmake;3.31.6"`) and `ANDROID_HOME` is
   set. A `subst` drive letter does not help (Gradle resolves the real
   path). After a failed build delete `android\app\.cxx` once.

   Permissions the app does not need (draw over other apps, external
   storage) are removed with `android.blockedPermissions` in `app.config.ts`.

   Backup: `android:allowBackup="true"` (Expo default) lets Android Auto
   Backup copy the learner database to the user's Google backup (25 MB
   limit, roughly nightly, Wi-Fi, idle) and restore it on reinstall or a
   new phone – helpful, not guaranteed. The database (`dbName` in
   `langpair.json`) uses SQLite's rollback journal
   (`PRAGMA journal_mode = DELETE` in `src/data/expoDb.ts`), so a backup
   never misses writes waiting in a `-wal` file.
4. The file to upload: `android/app/build/outputs/bundle/release/app-release.aab`.
   Copy it to `release/freelingo-tr-ko-<version>-<versionCode>.aab` (gitignored).

## Testing a release build on a phone

The AAB cannot be installed directly. For a phone test build a release APK
with the same key: `cd android` then `gradlew.bat assembleRelease`, and
install `android/app/build/outputs/apk/release/app-release.apk` with
`adb install -r`. `release-tests/phone-smoke.yaml` (Maestro, appId
`com.freelingo.tr.ko`) plays onboarding, lesson 1 and turns reminders on.
Check:

- Korean speech: a listening exercise speaks with a `ko-KR` voice (the
  `ttsLocale` in `langpair.json`); prefer an offline voice (identifier ending
  in `-local`). Hangul-module sounds are checked one by one on the TTS audit
  screen (PROGRESS.md Phase 5, `docs/spikes/tts-ko.md`).
- No Korean voice: remove the Korean voice data in the phone's TTS
  settings; the "Korean voice missing" card appears, its button opens the
  TTS settings, and listening exercises are skipped instead of failing.
- Hangul renders in every screen with the system font (no tofu boxes, no
  syllable split across lines in tiles and buttons).
- Reminders: turn them on in Settings; a notification arrives at the set
  time (not testable in Expo Go).
- Finish a lesson; XP, streak and review schedule survive a restart.
- Install the next build over this one (`adb install -r`): progress stays.
