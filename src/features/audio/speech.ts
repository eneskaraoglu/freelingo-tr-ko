import * as Speech from 'expo-speech';

import { pickVoice } from '../../core/voice';

// On-device English speech (docs/spikes/tts.md). The voice list is read once
// and cached; if it cannot be read, the platform picks a voice by language.
const LANGUAGE = 'en-US';
let voicePromise: Promise<string | undefined> | null = null;

function englishVoice(): Promise<string | undefined> {
  voicePromise ??= Speech.getAvailableVoicesAsync()
    .then((voices) => pickVoice(voices, LANGUAGE))
    .catch(() => undefined);
  return voicePromise;
}

export async function speakEnglish(text: string, rate: number): Promise<void> {
  const voice = await englishVoice();
  await Speech.stop();
  Speech.speak(text, { language: LANGUAGE, rate, ...(voice ? { voice } : {}) });
}
