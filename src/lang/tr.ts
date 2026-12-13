import type { LanguageProfile } from './types';

const FOLD: Record<string, string> = { ı: 'i', ş: 's', ğ: 'g', ç: 'c', ö: 'o', ü: 'u' };
const SPECIAL = /[ışğçöü]/g;

// Turkish. Answers typed without Turkish letters are accepted with a note.
export const tr: LanguageProfile = {
  code: 'tr',
  locale: 'tr',
  foldLetters: (s) => s.replace(SPECIAL, (c) => FOLD[c] ?? c),
  specialLetters: SPECIAL,
  strictWords: new Set(),
  strictSuffixes: [],
};
