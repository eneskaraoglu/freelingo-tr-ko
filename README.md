# Freelingo – Learn Korean (tr -> ko)

Free, ad-free, offline-first Android app that teaches Korean to Turkish speakers.
A Hangul module first, then A1 (≈ the start of TOPIK I, level 1). Short lessons, spaced
repetition (FSRS), on-device text-to-speech. No account, no tracking.

> Status: early setup. The code base comes from the `tr -> en` Freelingo app and is being
> made language-pair neutral; the Korean course is not written yet. See `PROGRESS.md`.

## Language-pair architecture

Each language pair is a separate app and repository, built from the same code base.

- `langpair.json` – the only place with pair-specific settings (source/target language,
  package name, TTS locale, app name, database name, signing property prefix).
- `src/i18n/<source>.ts` – interface text in the source language.
- `src/lang/<code>/` – language profiles: normalization, tokenization, typo rules,
  strict words, reading fields. Korean: NFKC, jamo-level typo distance, strict particles,
  spacing (띄어쓰기) tolerance.
- `content/<source>-<target>/` – the course (sections, units, lessons, items, reference
  sheets), validated by a zod schema and content rules (`npm run validate:content`).
- Non-Latin scripts: items and sentences carry the target script plus optional readings
  (`rom` romanization, `pron` pronunciation spelling, `ruby` for kana/kanji or hanzi/pinyin).
  Romanization can be switched off and fades out as levels progress.

## Getting started

Requirements: Node >= 22.13; JDK 17 and the Android SDK for release builds.

1. `npm install` (also enables the repo's git hooks)
2. `npx expo start`, open in Expo Go, or `npm run android`
3. `npm run check`

For Korean audio the device needs a Korean text-to-speech voice
(Android: Settings → Text-to-speech → Google → Install voice data → Korean).
The app tells the learner when the voice is missing.

### Local configuration from templates

| Template | Copy to | Purpose |
|---|---|---|
| `keystore.properties.example` | `keystore.properties` | Release signing (maintainers only) |
| `.env.example` | `.env` | Reserved; the app currently needs no environment variables |

These files are gitignored. Never commit the real ones.

### Release signing (maintainers only)

1. Create an upload key **outside** the repo:
   `keytool -genkeypair -v -keystore <path>/upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000`
2. Copy `keystore.properties.example` to `keystore.properties` and fill in the path and
   passwords, or set `FREELINGO_TR_KO_UPLOAD_*` in `~/.gradle/gradle.properties`.
3. `npx expo prebuild --platform android --clean`, then `cd android && gradlew bundleRelease`.

See `docs/BUILD.md`.

## Deriving a new language pair (e.g. `en -> ko`, `tr -> ja`, `tr -> zh`)

1. Create a new repository from this one (no history needed) and edit `langpair.json`.
2. Add `src/i18n/<source>.ts` if the source language is new (e.g. `en`).
3. Add `src/lang/<target>/` if the target language is new (e.g. `ja`: kana/kanji with
   furigana in `ruby`, Hepburn `rom`, no word spaces so tiles are authored; `zh`: hanzi with
   pinyin and tones).
4. Write the course in `content/<source>-<target>/` from scratch for the target language's
   grammar. Never translate another pair's course.
5. `npm run content:index && npm run check`.
6. New brand assets (`assets/`, `store/`), new upload key, new Play Console app, versionCode 1.

Full checklist: `docs/LANG_PAIR.md`.

## License

Code: Apache-2.0 (`LICENSE`). Course content in `content/`: CC BY-SA 4.0 (`content/LICENSE`).
The name "Freelingo", the logo and the store graphics are not covered by these licenses
(`TRADEMARKS.md`). Forks must use their own name, icon and package name.
