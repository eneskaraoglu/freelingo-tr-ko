# Progress

Current phase: **Phase 7 – Hangul module**: units done and 1.1.0 (3) sent for review for closed testing 2026-12-22, next the open tasks of Phases 3–5

Rule: one task per session. Tick the box, add a log line, commit.

**Work order** (this decides the next task, not the order of the phases below): the Hangul
units u03–u10 in Phase 7 → the open tasks of Phases 3, 4 and 5 → the A1 units in Phase 8.
Phase 8 units do not start before Phase 4 is done.

The `tr -> en` reference app is `D:\CODE-BASE\MOBIL\freelingo\freelingo-tr-en` (repo `codeek-lang`, read only). Its
`docs/SPEC.md`, `BUILD.md`, `RELEASE.md`, `CONTENT_SOURCES.md`, `content-review-checklist.md`
and `spikes/` were copied as a starting point and still describe `tr -> en`; they are
adapted to `tr -> ko` in the tasks below. Conventions follow the sibling `tr -> de` repo
(`langpair.json`, `src/lang`, `src/i18n`, `.githooks`), so the pair abstraction can be shared.

## Provisional owner decisions (2026-12-13, confirm or change)

The owner approved the plan with "devam" without answering the open questions; the
recommended defaults below are used until the owner says otherwise.

| # | Question | Provisional answer |
|---|---|---|
| 1 | Code base | Bootstrapped from `codeek-lang`; same conventions as `tr -> de`. Phase 3 should reuse the `tr -> de` abstraction if it lands first |
| 2 | Name / color / icon | Launcher "Freelingo", store title "Freelingo: Korece Öğren", brand color `#1A6FD8`; icon: the Freelingo mark shared by every Freelingo app with the Turkish flag (small, behind) and the South Korean flag (large, in front) at the bubble's bottom right (owner, 2026-12-19; replaces the "KO" badge and indigo colours of 2026-12-13) |
| 3 | Ads / IAP / Firebase | None (as the reference and `tr -> de`) |
| 4 | License | Code Apache-2.0, content CC BY-SA 4.0, brand in TRADEMARKS.md |
| 5 | Native Korean reviewer | **OPEN** – none yet. Unreviewed units are drafts: allowed in internal and closed testing, never in a production release (owner, 2026-12-22) |
| 6 | Recorded audio for Hangul sounds that TTS gets wrong | **OPEN** – decide after the TTS audit (Phase 5) |
| 7 | Readings | Revised Romanization + Hangul pronunciation spelling (`pron`); "Auto" fades by section policy and FSRS stability |
| 8 | Korean keyboard typing | Off by default, switch in Settings |
| 9 | A1 grammar scope | Broad A1 (owner, 2026-12-22): 안/못, -고 싶어요, -(으)세요, past -았/었어요 and future -(으)ㄹ 거예요 are in; 합니다체 as set phrases only, no 반말 |
| 10 | iOS | `bundleIdentifier` set; only Android builds |
| 11 | Privacy URL / contact email | `eneskaraoglu.github.io/freelingo-tr-ko/privacy/`; contact email in `store/listing.md` **OPEN** (public repo) |
| 12 | Korean references | 국립국어원 rules (표준 발음법, 로마자 표기법, 한글 맞춤법) as references; all text original, no dataset reuse (krdict not used; default of the plan approved 2026-12-22) |
| 13 | GitHub repo | Exists (`origin`); push only with owner approval |
| 14 | Order of new lessons | Hangul units u03–u10 now, with today's exercise types; A1 units u11–u25 after Phase 4 (owner, 2026-12-22) |

## Phase 1 – Bootstrap
- [x] Copy the tracked files of the `tr -> en` code base (no history, no build output), drop its course content, phase docs, phone checks, store screenshots and English-only scripts; add LICENSE, TRADEMARKS.md, langpair.json, `.example` templates, `.githooks/`, CLAUDE.md, README.md

Known state after Phase 1: `content/en-tr/` is gone, so `src/data/bundledContent.ts`,
`validate:content` and the tests that load the bundled course fail until Phase 3.

## Phase 2 – Pair identity
- [x] `app.json` → `app.config.ts` reading `langpair.json` (name, slug, `com.freelingo.tr.ko`, iOS bundle ID, brand color), version 1.0.0, versionCode 1; `package.json` name/version; `eas.json` `appVersionSource: local`
- [x] `plugins/withReleaseSigning.js` reads `keystore.properties` or `<signingPropertyPrefix>_*`; DB name and privacy URL from `langpair.json`; `release-tests/phone-smoke.yaml` appId
- [x] Rewrite `docs/BUILD.md` and `docs/RELEASE.md` for this app (placeholder key path, no `tr -> en` release history)

## Phase 3 – Language-pair abstraction (shared with `tr -> de`)
- [x] `src/config/langPair.ts` (zod-validated `langpair.json`)
- [x] UI strings to `src/i18n/tr.ts` with a target-language name table (no "İngilizce" literals)
- [x] Language profiles `src/lang/{tr,en}`; grading takes `source`/`target` instead of `'en'`/`'tr'`
- [x] Neutral content fields: `direction: toSource|toTarget`, matchPairs/sheet `{ target, source }`; item `lex` validated per target profile
- [x] `npm run content:index` generates the static content imports from `course.json`; validation fails when it is stale
- [ ] Move tests to a neutral fixture course; `tests/no-hardcoded-lang.test.ts`
- [ ] Adapt `docs/SPEC.md` to `tr -> ko` and add `docs/LANG_PAIR.md`

## Phase 4 – Non-Latin script layer and Korean answer checking
- [ ] Reading fields `rom`, `pron`, `ruby`, `tts`, `audio` on items and target texts; section `romanization` policy and `topik` level
- [ ] Romanization setting (Auto / Always / Off) with fading by section policy and FSRS stability ≥ 7 days; tap to show
- [ ] Attached tiles (`"+는"`) for wordBank/listenTap; spaceless joining for future ja/zh
- [ ] New exercise types `intro`, `listenChoose`, `scriptBuild` (jamo → syllable via `0xAC00 + (L×21+V)×28+T`)
- [ ] `src/lang/ko`: NFKC + zero-width cleanup, jamo-level (NFD) typo distance with ≥ 4 jamo, strict particles, `correctWithSpacing` for 띄어쓰기, stem hints with 1-syllable minimum
- [ ] "Korean keyboard" setting; typing-to-target exercises become tiles when it is off
- [ ] `scripts/romanize.ts` (RR with liaison, nasalization, aspiration, ㅎ weakening) and validator rules: script check, `rom` presence/charset, particle allomorphs by batchim, regular conjugation of `lex`, digits in TTS text

## Phase 5 – Korean TTS
- [ ] (`speakTarget()` with `ttsLocale` done 2026-12-13) voice status `ok | networkOnly | missing | unknown`, retry and re-check on foreground
- [ ] "Korean voice missing" card with Android TTS settings intents (`expo-intent-launcher`); listening skipped and audio buttons disabled while no voice
- [ ] Dev-only TTS audit screen for all Hangul-module sounds; results on Google TTS, Samsung TTS and iOS in `docs/spikes/tts-ko.md`

## Phase 6 – Git protections
- [x] `package.json` `prepare` → `git config core.hooksPath .githooks`; tests for `.githooks/rules.js`
- [ ] CI: `validate:content`, commit-message lint, gitleaks
- [ ] `.claude/settings.json`: empty attribution, ask before `git push`, deny reading keystore/env files

## Phase 7 – Curriculum and Hangul module
Unit plan and authoring rules: `docs/curriculum-tr-ko.md` §3 and §6.
- [x] `docs/curriculum-tr-ko.md`: TOPIK mapping, Hangul module (H1–H9), A1 sections and ~16 units, can-do goals, word lists, Turkish speakers' typical difficulties and the similarities used (SOV, suffixes, bu/şu/o, var/yok, vowel-harmony-like -아요/-어요, ㅡ ≈ ı)
- [ ] Rewrite `docs/content-review-checklist.md` and `docs/CONTENT_SOURCES.md` for Korean

Hangul units, one per session, each passing `validate:content` (u01 = H1 is released):
- [x] u03 – H2 Ünsüzler 1 (ㄱ ㄴ ㄷ ㄹ ㅁ)
- [x] u04 – H3 Ünsüzler 2 (ㅂ ㅅ ㅈ ㅎ)
- [x] u05 – H4 ㅐ ve ㅔ (ㅐ ㅔ ㅒ ㅖ)
- [x] u06 – H5 Soluklu ünsüzler (ㅋ ㅌ ㅍ ㅊ)
- [x] u07 – H6 Sert ünsüzler (ㄲ ㄸ ㅃ ㅆ ㅉ)
- [x] u08 – H7 Bileşik ünlüler (ㅘ ㅝ ㅟ ㅢ ㅚ ㅙ ㅞ)
- [x] u09 – H8 Son ünsüz 1 (final ㄴ ㅁ ㅇ ㄹ)
- [x] u10 – H9 Son ünsüz 2 ve ulama (final ㄱ ㄷ ㅂ, liaison) + section review
- [ ] Onboarding "Hangul okuyabiliyorum" jump

## Phase 8 – Korean A1 course
Not before Phase 4 is done. One unit per session (`content: …`), each passing `validate:content`
and sent for review (u02 is released):

- [ ] u11 – Tanışalım
- [ ] u12 – Bu ne?
- [ ] u13 – Var mı, nerede?
- [ ] u14 – Sayılar 1
- [ ] u15 – Ne yapıyorsun?
- [ ] u16 – Nereye, nerede?
- [ ] u17 – Sayılar 2 ve sayaçlar + section review
- [ ] u18 – Saat ve günler (opens section `tr-ko.s3` Temel 2)
- [ ] u19 – Yemek ve sipariş
- [ ] u20 – Yapmıyorum, yapamıyorum
- [ ] u21 – Ailem
- [ ] u22 – Dün ne yaptın?
- [ ] u23 – Alışveriş
- [ ] u24 – Hava ve mevsimler
- [ ] u25 – Planlarım + section review
- [ ] Reference sheets (particles and their Turkish mapping, number systems and counters, -아요/-어요 table, question words, location nouns)

## Phase 9 – Brand, store and first release
- [x] Icons, splash and feature graphic with the "KO" badge and indigo brand colors
- [x] Two-flag icon shared by every Freelingo app (owner, 2026-12-19): Turkish and South Korean flags, blue brand colour, generated from `store/brand.json` by `npm run store:graphics`
- [ ] Store listing texts for "Freelingo: Korece Öğren" (written 2026-12-19, only what the app has today); new phone screenshots
- [x] New upload key outside the repo; privacy policy page
- [ ] First signed AAB 1.0.0 (versionCode 1), phone smoke test; Play Console upload is the owner's step (AAB built 2026-12-19 as `release/freelingo-tr-ko-1.0.0-1.aab`; smoke test and upload open)

## Phase 10 – Hearing the target language (owner request 2026-12-19, ported from `tr -> en` A1)
- [x] A1 Word audio in every exercise: 🔊 next to target-language prompts, target choices / pair words / tiles spoken on tap, 🔊 next to the target answer in the feedback panel (SPEC §8.4)
- [ ] A2 Autoplay: speak a target-language prompt once when it appears; Settings switch (profile schema change), default on, follows "can't listen now"

## Log

- 2026-12-13 – Bootstrap – Plan approved by the owner ("devam"); open questions answered provisionally (table above). Tracked files of the `tr -> en` code base exported with `git archive` (no `.git`, `android/`, `node_modules`, `release/`, `.generated/`); left out `content/en-tr/`, phase docs, phone checks, store screenshots and the CEFR-J wordlist and lesson-draft scripts; added LICENSE, `content/LICENSE`, TRADEMARKS.md, `langpair.json`, `.example` templates, `.githooks/` (not enabled yet), CLAUDE.md, README.md and this file. Tests that need the bundled course fail until Phase 3.
- 2026-12-13 – app.config.ts – `app.json` replaced by `app.config.ts` (same file as `tr -> de`), which takes name, slug, package (`com.freelingo.tr.ko`, also the iOS bundle ID) and brand color (adaptive icon, splash) from `langpair.json` and the version from `package.json`; versionCode 1, version 1.0.0; npm package renamed `freelingo-tr-ko`; `eas.json` reads versions locally. `npx expo config` resolves it. appConfig tests: 9. Icons are still the `tr -> en` blue ones on the new indigo background until Phase 9; `docs/BUILD.md` still says `app.json` until its rewrite in this phase. 3 suites (513 tests pass), typecheck and lint still fail only on the missing `content/en-tr/` imports until Phase 3.
- 2026-12-13 – Icon – Out of phase order at the owner's request: the spark of the Freelingo mark is replaced by an orange "KO" badge (letters drawn as shapes, no font), background gradient #4A5BC4 → #26318A around the brand color, F in #3949AB. All four icon SVGs and the feature graphic (tagline "Kısa derslerle Korece öğren") re-rendered with `npx tsx store/render-graphics.ts`. Adaptive foreground reaches 310.5 px from the centre (safe zone 312.9 px); the monochrome icon cuts "KO" out of the badge. The same badge slot suits other pairs (e.g. "DE", "ES"). `store/listing.md` still describes `tr -> en`.
- 2026-12-13 – Signing, DB, privacy URL – Same change as `tr -> de`: release signing reads `keystore.properties` first, then `FREELINGO_TR_KO_UPLOAD_*` Gradle properties (never the `tr -> en` `FREELINGO_UPLOAD_*`); DB file `freelingo-tr-ko.db` and the privacy policy URL come from `langpair.json`; `release-tests/phone-smoke.yaml` targets `com.freelingo.tr.ko`. Tests: `plugins/__tests__/withReleaseSigning.test.js` (5), `tests/pairIdentity.test.ts` (2), settings privacy link. A real `expo prebuild` produced `com/freelingo/tr/ko/MainActivity.kt`, namespace/applicationId `com.freelingo.tr.ko`, versionCode 1 and the pair signing block (the generated `android/` was deleted again). 3 suites (520 tests pass), typecheck and lint still fail only on the missing `content/en-tr/` imports until Phase 3.
- 2026-12-13 – BUILD/RELEASE docs – Rewritten from the `tr -> de` versions for `com.freelingo.tr.ko`: own upload key (`freelingo-tr-ko-upload.jks`, `keystore.properties` or `FREELINGO_TR_KO_UPLOAD_*`), version in `package.json` and `VERSION_CODE` in `app.config.ts`, Play Console steps, no `tr -> en` key location or release history; the phone check adds Korean speech, the missing-voice card and Hangul rendering. Phase 2 done.
- 2026-12-13 – Typed pair config – Same as `tr -> de`: `src/config/langPair.ts` validates `langpair.json` with zod (ISO 639 codes, source ≠ target, `pairId` = source-target, Android package, TTS locale of the target language, store title ≤ 30, slug, `.db` name, #RRGGBB color, https privacy URL, signing prefix); the database and the privacy link read it from there. Tests: 15 (fixture uses `tr -> ko` values).
- 2026-12-13 – i18n – Same change as `tr -> de` (its patch applied to identical files): `src/features/strings.ts` → `src/i18n/tr.ts` built per pair, `src/i18n/index.ts` picks the catalog by `sourceLang`; the target language name comes from a table of Turkish forms, here extended with ko (Korece/Korecesi), es, ja, zh next to de and en. Tests read pair-dependent texts from the catalog; `src/i18n/__tests__/i18n.test.ts` (7) checks the Korean forms. 542 tests pass; remaining "English" mentions are in grading, schema and `speakEnglish` (next task and Phase 5).
- 2026-12-13 – Language profiles – Same change as `tr -> de` (patch applied to identical files): `src/lang` profiles (locale, contractions, letter folding, strict words/endings) for tr, en, de and a Korean skeleton `src/lang/ko.ts` (full Korean rules in Phase 4); grading, hints, course words, sheet drills and the validator ask the profile of the answer side.
- 2026-12-13 – Neutral content fields – Same change as `tr -> de`: directions `toTarget`/`toSource`, matchPairs and sheet examples `{ target, source }`, course.json `sourceLang`/`targetLang` checked against `langpair.json` and the profiles (rule 13), item `forms` and `lex` (rule 14). Korean `lexSchema` in `src/lang/ko.ts`: `dict` (…다), `polite`, `past`, `irregular` (ㄷ ㅂ ㅅ ㅎ ㄹ 르 으), `numberSystem` (native/sino), `counter`, `hanja`; 3 tests.
- 2026-12-13 – Draft starter course – Owner asked to continue until the app can be tried on a phone. `content/tr-ko/`: u01 "Hangul: Ünlüler" (아 어 오 우 으 이, 야 여 요 유, 아이 오이 우유 여우) and u02 "Merhaba!" (greetings, 가세요/계세요, 저는 … 이에요), 29 items, 76 exercises, written for Korean grammar (not translated), mostly choice, matching and listening (no Korean keyboard needed). `validate:content`: 0 errors, 0 warnings. **Draft, not reviewed by a native speaker** (`content/tr-ko/DRAFT.md`); the real curriculum is still Phase 7. `tests/content.test.ts` checks `content/<pairId>`.
- 2026-12-13 – Content index – `npm run content:index` (`scripts/contentIndex.ts`, pure and tested) writes `src/data/bundledContent.generated.ts` with static imports of `content/<pairId>/` course, items, released, units (path order) and sheets; `tests/contentIndex.test.ts` fails when it is stale and `npm run check` runs it with `--check`. `bundledContent.ts` validates with the pair; `snapshot-release` and `review-export` use `pairId`. The `tr -> en` release SQL samples were removed (no `tr -> ko` release yet; `releaseUpgrade.test.ts` handles none). **`npm run check` passes completely for the first time: 576 tests.**
- 2026-12-13 – speakTarget – `speakEnglish` (fixed en-US) replaced by `speakTarget`, which speaks with `ttsLocale` from `langpair.json` (ko-KR) and prefers an offline (`-local`) voice of it; all five callers switched; `src/features/audio/__tests__/speech.test.ts` (2) and the listenTap, guidebook and sheets tests expect the pair locale. Voice-missing check and card stay in Phase 5. 578 tests pass.
- 2026-12-13 – First phone run – Expo Go on an LG V30 (Android 9) through Metro on port 8082: welcome ("Ücretsiz Korece öğren"), starting point, daily goal, path with Hangul (Pre-A1) and Temel 1 (A1), lesson 1 of u01 played through choice, "Korecesi hangisi?" and matching exercises; Hangul renders with the system font. Findings for later tasks: the phone has **no Korean TTS voice** (Google TTS lists only en-us), so listening needs the Phase 5 voice-missing card; the unit card counts letters as "kelime" (0/14 kelime öğrenildi).
- 2026-12-19 – Two-flag icon – owner standardised the icon of all five Freelingo apps: same mark, blue `#1A6FD8` (`brandColor` was `#3949AB`), launcher name "Freelingo", and the source flag (small, behind) and target flag (large, in front) at the bubble's bottom right; replaces the "KO" badge. Shared files `store/graphics/{flags,build}.ts`, `store/render-graphics.ts` and `store/__tests__/graphics.test.ts` (same as `tr -> de`) build the sources from `store/brand.json`. `store/listing.md` still described the `tr -> en` course: names and short descriptions are now for Korean, the full descriptions and captions are TODO for Phase 9. 14 tests.
- 2026-12-19 – First upload prepared – owner asked to prepare the first Google Play upload with an AAB although the course is still small (it freezes today's lesson and item IDs). Upload key `freelingo-tr-ko-upload` (PKCS12, RSA 2048, CN=Freelingo tr-ko, SHA-256 53:FA:E1:…:9B:0F) created in D:/CODE-BASE/MOBIL/freelingo-signing next to the other Freelingo keys, random password never printed, README without the password there; Gradle reads it from `FREELINGO_TR_KO_UPLOAD_*` in ~/.gradle/gradle.properties. Privacy policy page published on the site repo (eneskaraoglu.github.io/freelingo-tr-ko/privacy/). `content:release` recorded 1.0.0 (1), then prebuild and `bundleRelease assembleRelease` signed with the new key (checked); `release/freelingo-tr-ko-1.0.0-1.aab` and `.apk`. Still open: phone screenshots and smoke test (phone not connected), creating the app in Play Console and the upload (owner; no browser or Play API access here). `releaseUpgrade.test.ts` still expected the `tr -> en` lesson IDs; it now uses `langPair.pairId` like `tr -> de`, with the sample `src/data/__tests__/releases/1.0.0.sql`.
- 2026-12-19 – Play Console – app "Freelingo: Korece Öğren" (com.freelingo.tr.ko, tr-TR, free) created; internal testers "Tanıdık Test Listesi"; store listing draft (tr-TR texts, icon, feature graphic; screenshots missing). App content (privacy URL, no ads, no sign-in, no advertising ID (APK has no AD_ID permission), not government/financial/health, target ages 13-15/16-17/18+, data safety: nothing collected or shared) and the IARC content rating (All Other App Types, educational, no other content: ClassInd L, ESRB Everyone) were completed in Play Console through Claude in Chrome at the owner's request. The 1.0.0 AAB was rejected: a tr-es AAB dropped into this app's release first made Play register the tr-es upload key (SHA-1 48:CF:75:7E…) for it. An upload key reset to this app's own key (freelingo-tr-ko-upload-certificate.pem in the signing folder) is the owner's step to submit; after Google approves it, upload release/freelingo-tr-ko-1.0.0-1.aab again.
- 2026-12-19 – Upload key reset – the owner submitted the reset to freelingo-tr-ko-upload (certificate SHA-1 49:87:D3:89…); Play Console says the new upload key becomes valid on 2026-12-21 at 20:51. Then upload release/freelingo-tr-ko-1.0.0-1.aab to internal testing.
- 2026-12-19 – Folder move – the Freelingo checkouts and the signing folder now live under `D:\CODE-BASE\MOBIL\freelingo\` (`freelingo-tr-en` is the `codeek-lang` checkout, renamed locally; the GitHub repo keeps its name); the upload key paths in `~/.gradle/gradle.properties` and tr-es `keystore.properties` point to `freelingo\freelingo-signing`.
- 2026-12-19 – A1 Word audio – ported the `tr -> en` change: `useSpeakTarget` (Settings speed), 🔊 on target prompts (`promptSide` = target) in selectMeaning / wordBank / typeAnswer, target choices, matchPairs target column, wordBank target tiles and fillBlank choices spoken on tap, 🔊 next to the target answer in FeedbackPanel (`targetAnswer` in src/core/lesson/spokenAnswer.ts); AudioButton follows the speed setting; 16 new tests, `npm run check` green. No missing-voice check yet (Phase 5): without a Korean voice the buttons stay silent. No `tts` field exists yet, so texts go to TTS as written; today's exercise texts hold no bare jamo.
- 2026-12-19 – Release 1.0.1 (versionCode 2) – owner asked to ship the word-audio change (A1) to Google Play: version raised, prebuild and `bundleRelease assembleRelease` signed with the upload key (certificate checked against the previous AAB), `release/freelingo-tr-ko-1.0.1-2.aab` and `.apk`, `content:release` recorded, `npm run check` green. Target track: internal testing, once the reset upload key is valid (2026-12-21 20:51); 1.0.0 (1) was never uploaded. Not smoke-tested on a phone.
- 2026-12-21 – First Play upload – the reset upload key became valid (Play Console upload key SHA-1 49:87:D3:89…:24:9A checked against `release/freelingo-tr-ko-1.0.1-2.aab`); 1.0.1 (2) uploaded to internal testing (AAB dropped in by the owner, the failed 1.0.0 row of 2026-12-19 removed from the draft, Turkish release notes and publishing through Claude in Chrome). 7 phone screenshots of lesson 1 taken on the emulator (release APK, status bar demo mode) and saved as 1080x1920 (9:16, white side margins) in `store/screenshots/phone/`; in Play Console: category Education, contact email, screenshots, AI asset declaration "do not label", 1.0.1 promoted to Closed testing - Alpha (all countries, tester list "Tanıdık Test Listesi"), all changes sent for Google review (the app shows its icon and name only after that review).
- 2026-12-22 – Curriculum – `docs/curriculum-tr-ko.md`: Hangul module H1–H9 (u01, u03–u10: 36 letter items, 81 words), A1 sections Temel 1 (u02, u11–u17) and Temel 2 (u18–u25) with can-do goals, grammar and main words, Turkish speakers' difficulties, approximate TOPIK mapping, reference sheets, authoring rules for Hangul units before Phase 4. Owner decisions 5, 9, 12 and 14 recorded; Phase 7 and 8 split into one task per unit. The Korean in the plan is not reviewed by a native speaker. No content or code changed.
- 2026-12-22 – u03 Hangul: Ünsüzler 1 – ㄱ ㄴ ㄷ ㄹ ㅁ taught as 가 나 다 라 마, plus nine words (나무 나라 고기 다리 머리 누나 어머니 구두 아기): 14 items, 2 learn lessons and a unit review, 43 exercises. Syllables with other known vowels (고, 구, 러/로, 느/누) practise reading blocks and the ㅓ/ㅗ and ㅡ/ㅜ contrasts by eye; listening uses whole words only. Second unit of `tr-ko.s1`, before u02 on the path; `contentVersion` 2. Draft, not reviewed by a native speaker; not tried on a phone.
- 2026-12-22 – Git hooks – `npm install` (`prepare`) points git at `.githooks/`, same as `tr -> de`: commit messages and secret files are checked on every commit; `tests/githooks.test.ts`. The hooks had never been active in this checkout.
- 2026-12-22 – Generated reviews for Hangul – owner asked to continue up to a releasable version. Generated review, practice and jump exercises no longer ask the learner to type Korean (`needsOwnKeyboard` in the language profile: choose the word instead; the Settings switch stays in Phase 4), never ask a single letter by ear, and never offer a word with the same text or meaning as a wrong choice or pair (SPEC §6.8). The review sheet names the course's languages. 10 new tests with the hooks.
- 2026-12-22 – u04 Hangul: Ünsüzler 2 – ㅂ ㅅ ㅈ ㅎ as 바 사 자 하 and ten words (바다 버스 사자 모자 바지 지도 하나 아버지 주스 도시): 14 items, 2 learn lessons and a unit review, 44 exercises. Draft, not reviewed by a native speaker.
- 2026-12-22 – u05 Hangul: ㅐ ve ㅔ – ㅐ ㅔ ㅒ ㅖ and eight words (개 새 배 노래 메뉴 가게 시계 얘기): 12 items, 2 learn lessons and a unit review, 44 exercises. ㅐ/ㅔ are contrasted by eye only. Draft, not reviewed by a native speaker.
- 2026-12-22 – u06 Hangul: Soluklu ünsüzler – ㅋ ㅌ ㅍ ㅊ and nine words (코 커피 토마토 포도 치마 차 기차 카드 피자): 13 items, 2 learn lessons and a unit review, 45 exercises. Plain/aspirated pairs are contrasted by eye only until the TTS audit. Draft, not reviewed by a native speaker.
- 2026-12-22 – u07 Hangul: Sert ünsüzler – ㄲ ㄸ ㅃ ㅆ ㅉ and nine words (아빠 오빠 토끼 꼬리 아저씨 찌개 또 싸요 짜요): 14 items, 2 learn lessons and a unit review, 44 exercises. Tense/plain/aspirated are contrasted by eye only. Draft, not reviewed by a native speaker.
- 2026-12-22 – u08 Hangul: Bileşik ünlüler – ㅘ ㅝ ㅟ ㅢ ㅚ ㅙ ㅞ and eleven words (사과 뭐 귀 의사 의자 회사 과자 돼지 왜 가위 웨이터): 18 items, 3 learn lessons and a unit review, 59 exercises. ㅙ/ㅚ/ㅞ are contrasted by eye only. Draft, not reviewed by a native speaker.
- 2026-12-22 – u09 Hangul: Son ünsüz 1 – final ㄴ ㅁ ㅇ ㄹ (안 암 앙 알) and thirteen words (산 눈 문 밤 봄 엄마 강 방 빵 물 말 서울 한글): 17 items, 2 learn lessons and a unit review, 45 exercises. Draft, not reviewed by a native speaker.
- 2026-12-22 – u10 Hangul: Son ünsüz 2 ve ulama – final ㄱ ㄷ ㅂ (악 앋 압), the seven final sounds, liaison and twelve words (책 밖 부엌 밥 집 앞 옷 낮 꽃 한국어 음악 있어요): 15 items, 2 learn lessons, a unit review and the section review, 60 exercises. The Hangul module (H1–H9) is complete. Draft, not reviewed by a native speaker.
- 2026-12-22 – Ready for a closed-testing release – 10 units, 32 lessons, 146 items (46 letters, 100 words and phrases), 460 exercises; the right answer of every exercise passes the app's own grading; store listing text updated in the repo. Not done yet: a native speaker's review, a run on a device, version bump, AAB, `content:release` (freezes the new IDs and Korean texts) and the Play upload.
- 2026-12-22 – Release 1.1.0 (versionCode 3) prepared – owner asked to prepare everything. Prebuild and `bundleRelease assembleRelease` signed with the upload key (SHA-1 49:87:D3:89…:24:9A, same as 1.0.1): `release/freelingo-tr-ko-1.1.0-3.aab` and `.apk`; `content:release` recorded (32 lessons, 146 items, schema v4), release notes in `store/listing.md`. Tried on an API 36 emulator: 1.0.1 with lesson 1 done, updated in place, progress kept; jump test (12 words), section review of u10 and lesson 3 of u08 played to the end with every answer accepted, guidebook u10 read, no crash. Not checked: Korean speech (emulator without sound), a real phone, a native speaker's review. Not uploaded, not pushed. Closed testing only.
- 2026-12-22 – 1.1.0 (3) sent to Google for review, closed testing Alpha, full rollout, with the owner's approval; the owner added the AAB. The new Turkish store description is saved in Play Console as a draft only: its review step asks for a declaration about AI-made store assets, which is the owner's to make. Production access still needs 12 opted-in testers for 14 days (4 today).
