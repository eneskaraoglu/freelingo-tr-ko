export type Lang = 'en' | 'tr';

// SPEC §6.3 step 5. Whole-word, lowercase keys; applied after lowercasing.
const EN_CONTRACTIONS: Record<string, string> = {
  "don't": 'do not',
  "doesn't": 'does not',
  "didn't": 'did not',
  "isn't": 'is not',
  "aren't": 'are not',
  "wasn't": 'was not',
  "weren't": 'were not',
  "haven't": 'have not',
  "hasn't": 'has not',
  "can't": 'cannot',
  "won't": 'will not',
  "i'm": 'i am',
  "you're": 'you are',
  "we're": 'we are',
  "they're": 'they are',
  "he's": 'he is',
  "she's": 'she is',
  "it's": 'it is',
  "that's": 'that is',
  "what's": 'what is',
  "there's": 'there is',
  "i've": 'i have',
  "you've": 'you have',
  "we've": 'we have',
  "they've": 'they have',
  "i'll": 'i will',
  "you'll": 'you will',
  "he'll": 'he will',
  "she'll": 'she will',
  "we'll": 'we will',
  "they'll": 'they will',
  "i'd": 'i would',
  "let's": 'let us',
};

const PUNCTUATION = /[.,!?;:"()\-–—]/g;

export function normalizeAnswer(text: string, lang: Lang): string {
  let s = text
    .normalize('NFC')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .toLocaleLowerCase(lang === 'tr' ? 'tr' : 'en');

  if (lang === 'en') {
    s = s.replace(/[a-z]+'[a-z]+/g, (word) => EN_CONTRACTIONS[word] ?? word).replace(/\bcan not\b/g, 'cannot');
  }

  return s
    .replace(PUNCTUATION, ' ')
    .replace(/(^|\s)'+|'+(?=\s|$)/g, '$1') // apostrophes only survive inside words
    .replace(/\s+/g, ' ')
    .trim();
}

export const wordsOf = (text: string, lang: Lang): string[] =>
  normalizeAnswer(text, lang).split(' ').filter(Boolean);
