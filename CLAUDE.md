# Project: Freelingo tr -> ko

Free, offline-first mobile app that teaches Korean (target) to Turkish speakers (source).
One app per language pair; this repo is the `tr -> ko` pair. Derived from the `tr -> en`
Freelingo code base, sharing its architecture but not its content.

## Language-pair terminology (standard)

- Write pairs as `source -> target`: `tr -> ko`, `en -> ko`, `tr -> ja`, `tr -> zh`.
- In IDs, folders and file names use `source-target`: `tr-ko`, `content/tr-ko/`.
- SOURCE = interface and explanation language; TARGET = language being taught.
- All pair-specific values live in `langpair.json`. Never hard-code a language name,
  locale, package name or course ID in `src/` (enforced by tests/no-hardcoded-lang.test.ts
  once PROGRESS.md Phase 3 is done).

## Session rules (read every time)

1. At the start of every session read `PROGRESS.md` and `docs/SPEC.md`.
2. Work on exactly ONE unchecked task from `PROGRESS.md` per session.
3. Present a short plan and wait for approval before writing code or documents.
4. Code: tests first, then implementation (TDD).
5. A task is done only when `npm run check` passes.
6. When done: tick it in `PROGRESS.md`, add a one-line Log entry, commit.
7. Ask instead of guessing when the spec is unclear or contradictory.
8. Keep `PROGRESS.md` and the docs up to date; they are the project's memory.

## Git rules

- Commit messages and PR titles/descriptions in English, Conventional Commits:
  `type(scope): summary` with type in feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert|content.
- No AI attribution anywhere: no `Co-Authored-By: Claude`, no "Generated with Claude Code",
  no robot emoji. (`.claude/settings.json` attribution is empty; `.githooks/commit-msg` rejects them.)
- Never `git push` without explicit approval from the owner in the current conversation.
- Never commit secrets: keystores (*.jks, *.keystore), keystore.properties, .env*,
  google-services.json, GoogleService-Info.plist, local.properties. Use the `.example` templates.

## Content rules

- Lesson content is never produced by mechanical/machine translation and never translated
  from another pair's course (e.g. the `tr -> en` content). It is written from Korean grammar
  (particles, 해요체 conjugation, speech levels, the two number systems, batchim and sound
  changes) and for Turkish speakers' typical difficulties (은/는 vs 이/가, plain/aspirated/tense
  consonants, ㅓ/ㅗ and ㅡ/ㅜ, ㄹ as r/l, choosing -아요/-어요).
- Main speech level is 해요체; 합니다체 only as introduced set phrases; no 반말 in A1.
- Levels: sections keep a CEFR tag and also carry a TOPIK level; the mapping is documented in
  `docs/curriculum-tr-ko.md` (approximate, not official).
- Every target-language text that a section's romanization policy requires carries a reviewed
  Revised Romanization (`rom`). Never send a bare jamo to TTS (use the `tts` field).
- Spell numbers in Hangul in any text that is spoken by TTS (세 시, not 3시).
- Do not test ㅐ/ㅔ or ㅙ/ㅚ/ㅞ by listening: they sound the same in modern Seoul speech.
- Every unit is reviewed by a native Korean speaker before release (docs/content-review-checklist.md).
- External text only from openly licensed sources listed in docs/CONTENT_SOURCES.md.
- Released lesson and item IDs are frozen (content/tr-ko/released.json); never rename or delete them.

## Legal and ethical guardrails

- Never decompile, unpack, or inspect Duolingo's (or any other app's) binaries,
  private APIs, or network traffic.
- Never copy another app's code, lesson content, sentences, audio, images,
  mascots, colors-as-brand, names, or logos.
- Research only from public sources and from using apps as a normal user. Cite sources;
  mark anything uncertain as UNVERIFIED.

## Tech stack / commands

Expo SDK 58 + React Native + TypeScript strict; SQLite on device; Jest + React Native
Testing Library; Maestro for end-to-end flows; on-device TTS (`ko-KR`, no paid APIs);
system fonts (no bundled CJK font). Node >= 22.13.
The developer machine is Windows: prefer cross-platform npm scripts.

- `npm install` (also enables the repo's git hooks once Phase 6 is done)
- `npm run check` (typecheck + lint + validate:content + tests)
- `npm run content:index` after adding unit/sheet files (Phase 3)
- `npm run romanize` to (re)generate Revised Romanization suggestions for review (Phase 4)
- `npx expo start` · `npm run e2e` (see `e2e/README.md`)

## Code layout

`src/core` logic · `src/data` storage · `src/features` screens · `src/lang/<code>` language
profiles (`ko`: NFKC, jamo-level typo distance, strict particles, spacing tolerance) ·
`src/i18n/<code>` UI strings · `content/<pair>` course JSON.
Small, pure functions for learning logic; no lesson content hard-coded in components.
