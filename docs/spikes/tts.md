# Spike: on-device text-to-speech (2026-10-18)

Question (PROGRESS.md, Phase 5): do Turkish and English voices exist on
the phone and work through Expo, offline, without paid APIs (CLAUDE.md)?

## Setup
- Library: `expo-speech` ~58.0.3 (uses the platform speech engine).
- Device: LG V30 (LG-H930), Android 9 (API 28), Expo Go, SDK 58.
- Method: a temporary screen listed voices with
  `Speech.getAvailableVoicesAsync()` and spoke three phrases with
  `Speech.speak()`, recording `onStart` / `onDone` / `onError`. The screen was
  not committed.

## Results – Android (LG V30)

| Check | Result |
|---|---|
| Voices installed | 473 total: 51 English, 11 Turkish |
| Offline en-US voices | yes, e.g. `en-us-x-tpf-local`, `en-us-x-sfg-local` (quality: Enhanced) |
| Offline tr-TR voices | yes, e.g. `tr-tr-x-tmc-local`, `tr-tr-x-mfm-local` (quality: Enhanced) |
| `en-US`, rate 1.0, "Hello, I am fine." | finished (`onDone`) in 3,818 ms |
| `en-US`, rate 0.7, same phrase | finished in 2,906 ms |
| `tr-TR`, rate 1.0, "Merhaba, ben iyiyim." | finished in 2,473 ms |

- Voices whose identifier ends in `-network` need internet; `-local` voices
  are on the device.
- The first phrase was slower than the slow-rate phrase, most likely because
  the engine starts up on first use. Whether rate 0.7 *sounds* slower was
  not measured – **UNVERIFIED** (check by ear).
- The voice list comes from the Google speech engine on this phone; other
  Android phones may have fewer voices – **UNVERIFIED**.

## iOS
Not tested: no iOS device available. iOS ships system voices for both
English and Turkish, but availability in Expo Go and offline use are
**UNVERIFIED**.

## Decisions for the listening exercise (SPEC §6.2 `listenTap`)
1. Speak with `language: 'en-US'` and prefer a voice whose identifier ends
   in `-local` (offline). Fall back to the language code alone if none.
2. Normal speed = rate 1.0, slow = rate 0.7 (SPEC §8.4 slow-play button,
   §8.8 speech-speed setting).
3. Call speech once when the screen opens to warm up the engine, so the
   first word is not delayed.
4. If no English voice exists, listening exercises are skipped for the
   session with a short note, as for "can't listen now" (SPEC §8.9).
