import type { LanguageProfile } from './types';

// SPEC §6.3 step 5. Whole-word, lowercase keys; applied after lowercasing.
const CONTRACTIONS: Record<string, string> = {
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

// English. Articles, he/she/it and a final -s/-es are what Turkish speakers
// learn, so they are never accepted as typos (SPEC §6.4, §2.7).
export const en: LanguageProfile = {
  code: 'en',
  locale: 'en',
  expandContractions: (s) =>
    s.replace(/[a-z]+'[a-z]+/g, (word) => CONTRACTIONS[word] ?? word).replace(/\bcan not\b/g, 'cannot'),
  strictWords: new Set(['a', 'an', 'the', 'he', 'she', 'it']),
  strictSuffixes: ['s', 'es'],
};
