import { langPair } from '../../config/langPair';
import { normalizeAnswer } from '../../core/grading/normalize';
import { pairLanguages, profileFor } from '../index';

describe('language profiles', () => {
  it('exist for both sides of this pair', () => {
    const { source, target } = pairLanguages(langPair.sourceLang, langPair.targetLang);
    expect(source.code).toBe(langPair.sourceLang);
    expect(target.code).toBe(langPair.targetLang);
  });

  it.each(['tr', 'en', 'de', 'ko'])('%s has its own code and locale', (code) => {
    const profile = profileFor(code);
    expect(profile.code).toBe(code);
    expect(profile.locale.startsWith(code)).toBe(true);
  });

  it('refuses a language without a profile', () => {
    expect(() => profileFor('xx')).toThrow('No language profile for "xx"');
  });

  it('lowercases with the language’s own rules', () => {
    expect(normalizeAnswer('IŞIK', profileFor('tr'))).toBe('ışık');
    expect(normalizeAnswer('I', profileFor('en'))).toBe('i');
    expect(normalizeAnswer('Straße', profileFor('de'))).toBe('straße');
    expect(normalizeAnswer('안녕하세요!', profileFor('ko'))).toBe('안녕하세요');
  });

  it('expands contractions only where the language has them', () => {
    expect(normalizeAnswer("I'm here", profileFor('en'))).toBe('i am here');
    expect(normalizeAnswer("Wie geht's?", profileFor('de'))).toBe("wie geht's");
  });

  it('folds special letters only for Turkish so far', () => {
    expect(profileFor('tr').foldLetters?.('çiğ')).toBe('cig');
    expect(profileFor('en').foldLetters).toBeUndefined();
    expect(profileFor('de').foldLetters).toBeUndefined();
    expect(profileFor('ko').foldLetters).toBeUndefined();
  });

  it('keeps the English learning targets strict', () => {
    const en = profileFor('en');
    for (const w of ['a', 'an', 'the', 'he', 'she', 'it']) expect(en.strictWords.has(w)).toBe(true);
    expect(en.strictSuffixes).toEqual(['s', 'es']);
  });
});

describe('Korean word details (lex)', () => {
  const lex = profileFor('ko').lexSchema!;
  const ok = (value: unknown) => lex.safeParse(value).success;

  it('accepts verbs with dictionary, 해요 and past forms and an irregular type', () => {
    expect(ok({ dict: '먹다', polite: '먹어요', past: '먹었어요' })).toBe(true);
    expect(ok({ dict: '듣다', polite: '들어요', past: '들었어요', irregular: 'ㄷ' })).toBe(true);
  });

  it('accepts the number system of a numeral and the hanja of a Sino-Korean word', () => {
    expect(ok({ numberSystem: 'native' })).toBe(true);
    expect(ok({ numberSystem: 'sino', hanja: '三' })).toBe(true);
    expect(ok({ counter: true })).toBe(true);
  });

  it('rejects malformed details', () => {
    expect(ok({ dict: '먹어요' })).toBe(false); // a dictionary form ends in 다
    expect(ok({ polite: 'meogeoyo' })).toBe(false); // Hangul only
    expect(ok({ irregular: 'x' })).toBe(false);
    expect(ok({ numberSystem: 'arabic' })).toBe(false);
    expect(ok({ gender: 'm' })).toBe(false); // German fields do not belong here
  });
});
