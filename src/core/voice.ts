import type { SpeechRate } from './types';

// Voice and speed choices for on-device speech (docs/spikes/tts.md).

const sameLanguage = (a: string, b: string) => a.replace('_', '-').toLowerCase() === b.toLowerCase();

// Prefer an offline voice (identifier ending in "-local"); otherwise any
// voice of the language. Undefined = let the platform choose by language.
export function pickVoice(voices: readonly { identifier: string; language: string }[], language: string): string | undefined {
  const matching = voices.filter((v) => sameLanguage(v.language, language));
  return (matching.find((v) => v.identifier.endsWith('-local')) ?? matching[0])?.identifier;
}

// Normal 1.0, "slow" setting 0.7 (SPEC §8.8); the slow-play button is
// slower than either (SPEC §8.4).
export function speechRate(setting: SpeechRate, slowButton: boolean): number {
  if (slowButton) return 0.6;
  return setting === 'slow' ? 0.7 : 1;
}
