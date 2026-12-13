# Spike: on-device speech recognition (2026-10-19)

Question (PROGRESS.md, Phase 10): can the "Sesli söyle" exercise (SPEC §6.9)
be graded automatically, **offline**, without any audio leaving the phone,
for free (CLAUDE.md)?

Scope of this spike: public documentation, a check of the test phone, and a
decision. A live test with a voice (someone speaking test sentences into a
release build) needs the owner and is listed under "Still to do".

## Options

| Option | How it works | Offline guarantee | Size | License | Sources |
|---|---|---|---|---|---|
| `expo-speech-recognition` with `requiresOnDeviceRecognition: true` | Uses the platform recognizer (Android `SpeechRecognizer`, iOS `SFSpeechRecognizer`) | Only where the device supports on-device recognition: **Android 13+ and iOS 17+** per the library README; on Android the language model must be downloaded first (`androidTriggerOfflineModelDownload`) | none in the app | MIT (library); recognizer is part of the OS | [README](https://github.com/jamsch/expo-speech-recognition) |
| Android system recognizer, default mode | Google app's recognition service | **No**: may use the network; "prefer offline" is only a hint – UNVERIFIED (the Android reference pages could not be read in this spike) | none | OS | [SpeechRecognizer](https://developer.android.com/reference/android/speech/SpeechRecognizer), [RecognizerIntent](https://developer.android.com/reference/android/speech/RecognizerIntent) |
| Vosk (Kaldi) | Model shipped with or downloaded by the app, runs in the app | Yes (all in the app) | `vosk-model-small-en-us-0.15` **40 MB** (WER 9.85 LibriSpeech clean) | Apache 2.0 (models and code) | [Vosk models](https://alphacephei.com/vosk/models) |
| whisper.cpp via `whisper.rn` | Whisper model runs in the app | Yes | `tiny` / `tiny.en` **~75 MB** (quantized smaller) | MIT | [whisper.rn models](https://mintlify.com/mybigday/whisper.rn/core-concepts/models), [DEV write-up](https://dev.to/ujjavala/offline-ai-on-mobile-tackling-whisper-llms-and-size-roadblocks-2lb7) |

Not Expo Go: every option is a native module, so it can only be tried in a
development or release build (README of `expo-speech-recognition`;
`whisper.rn` [installation](https://www.mintlify.com/mybigday/whisper.rn/installation)).
All of them need the microphone permission (`RECORD_AUDIO`), which the app
does not request today.

## Test phone (LG V30, Android 9, checked with adb)

- Default recognition service:
  `com.google.android.googlequicksearchbox/…/GoogleRecognitionService`
  (Google app 9.94).
- Android 9 is below the Android 13 the library names for on-device
  recognition, so **`requiresOnDeviceRecognition` cannot be used on this
  phone**. The system recognizer would be "maybe offline", which breaks the
  rule "never send audio to a server".
- So on this phone only an in-app model (Vosk, whisper) can grade speech
  offline.

## What recognition can and cannot do here

- It turns speech into text. Grading would compare that text with the
  expected sentence using the existing answer grader (§6.4: normalising,
  typos). That checks *whether the words were understood*, not
  pronunciation quality; scoring pronunciation is a different problem
  (Phase "Later" in SPEC §12).
- Learners' accents are not like the speakers the models were trained on;
  word error rates from benchmarks (above) will be worse for beginners –
  UNVERIFIED until the voice test. A wrong "incorrect" is worse than no
  check, so a failed match must never cost anything.

## Decision

1. **Self-check stays the default** for "Sesli söyle" (SPEC §6.9). It works
   on every phone, offline, with no permission.
2. Automatic checking comes later as an **optional extra**, only where it is
   guaranteed offline:
   - Android 13+ / iOS 17+: `expo-speech-recognition` with
     `requiresOnDeviceRecognition: true`, used only if
     `supportsOnDeviceRecognition()` is true and the English model is
     installed; otherwise fall back to self-check.
   - Older Android (like the test phone): not offered at first. An in-app
     Vosk model (+40 MB download on request, Apache 2.0) is the fallback
     candidate if the owner wants it there too.
3. A recognised match can confirm "Doğru"; a mismatch shows what was heard
   and lets the learner still rate themselves – never a forced "wrong".
4. Before shipping: add `RECORD_AUDIO`, update the privacy policy and the
   Play Data safety form ("audio is processed on the device and not
   stored or sent"), and record the model license in CONTENT_SOURCES.md
   if Vosk is used.

## Still to do (owner, needs a voice)

- Build a throwaway release build with `expo-speech-recognition` on an
  Android 13+ phone (or emulator with a microphone), speak the u01–u04
  speaking sentences, record recognised text and match rate.
- Same with Vosk small-en on the LG V30 (Android 9) to measure latency and
  accuracy on an older phone.
- iOS 17+: not tested, no device – UNVERIFIED.
