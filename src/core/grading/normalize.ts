import type { LanguageProfile } from '../../lang';

const PUNCTUATION = /[.,!?;:"()\-–—]/g;

// SPEC §6.3: the form two answers are compared in. Lowercasing and
// contractions follow the answer's language (src/lang).
export function normalizeAnswer(text: string, lang: LanguageProfile): string {
  let s = text
    .normalize('NFC')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .toLocaleLowerCase(lang.locale);

  if (lang.expandContractions) s = lang.expandContractions(s);

  return s
    .replace(PUNCTUATION, ' ')
    .replace(/(^|\s)'+|'+(?=\s|$)/g, '$1') // apostrophes only survive inside words
    .replace(/\s+/g, ' ')
    .trim();
}

export const wordsOf = (text: string, lang: LanguageProfile): string[] =>
  normalizeAnswer(text, lang).split(' ').filter(Boolean);
