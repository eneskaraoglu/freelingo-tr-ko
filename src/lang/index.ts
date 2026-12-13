import { de } from './de';
import { en } from './en';
import { ko } from './ko';
import { tr } from './tr';
import type { LanguageProfile, PairLanguages } from './types';

export type { LangSide, LanguageProfile, PairLanguages } from './types';

const PROFILES: Record<string, LanguageProfile> = { de, en, ko, tr };

export function profileFor(code: string): LanguageProfile {
  const profile = PROFILES[code];
  if (!profile) throw new Error(`No language profile for "${code}" in src/lang`);
  return profile;
}

export const pairLanguages = (source: string, target: string): PairLanguages => ({
  source: profileFor(source),
  target: profileFor(target),
});
