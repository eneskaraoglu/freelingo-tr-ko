import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { useCallback, useEffect } from 'react';

import { useProfile } from '../../app/AppContext';
import type { FeedbackSound } from '../../core/feedbackSound';

// Short sound effects (SPEC §6.5, §8.8): generated tones in assets/sounds
// (`npm run sounds`), one player each, created on first use and kept.
// They mix with other audio, so speech (expo-speech) is never cut.
export type SoundName = FeedbackSound | 'tap' | 'finish';

const SOURCES: Record<SoundName, number> = {
  tap: require('../../../assets/sounds/tap.wav'),
  correct: require('../../../assets/sounds/correct.wav'),
  correctSoft: require('../../../assets/sounds/correctSoft.wav'),
  wrong: require('../../../assets/sounds/wrong.wav'),
  finish: require('../../../assets/sounds/finish.wav'),
};

const players = new Map<SoundName, AudioPlayer>();
let modeSet = false;

function player(name: SoundName): AudioPlayer {
  let p = players.get(name);
  if (!p) {
    // The name rides along so tests (and debugging) can tell players apart.
    p = createAudioPlayer({ assetId: SOURCES[name], name });
    players.set(name, p);
  }
  return p;
}

export function playSound(name: SoundName): void {
  try {
    if (!modeSet) {
      modeSet = true;
      setAudioModeAsync({
        playsInSilentMode: false,
        interruptionMode: 'mixWithOthers',
        shouldPlayInBackground: false,
        allowsRecording: false,
      }).catch(() => {});
    }
    const p = player(name);
    // Restart from the top so quick taps never wait for the previous play.
    p.seekTo(0).catch(() => {});
    p.play();
  } catch {
    // A missing audio backend (web, odd devices) must never break a lesson.
  }
}

// Creates every player once, so the first tick of a session is not late
// (on the phone the first play ran before its track had loaded).
export function preloadSounds(): void {
  try {
    for (const name of Object.keys(SOURCES) as SoundName[]) player(name);
  } catch {
    // see playSound
  }
}

// `play(name)` honours the "Ses efektleri" switch; `play(null)` is a no-op
// so callers can pass `soundFor(outcome)` straight through.
export function useSounds(): (name: SoundName | null) => void {
  const enabled = useProfile().soundEffects;
  useEffect(() => {
    if (enabled) preloadSounds();
  }, [enabled]);
  return useCallback(
    (name: SoundName | null) => {
      if (enabled && name) playSound(name);
    },
    [enabled],
  );
}
