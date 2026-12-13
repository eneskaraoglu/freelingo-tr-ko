import raw from '../../../langpair.json';
import { langPair, parseLangPair } from '../langPair';

const valid = {
  sourceLang: 'tr',
  targetLang: 'ko',
  pairId: 'tr-ko',
  packageName: 'com.freelingo.tr.ko',
  ttsLocale: 'ko-KR',
  appName: 'Freelingo',
  storeTitle: 'Freelingo: Korece Öğren',
  slug: 'freelingo-tr-ko',
  dbName: 'freelingo-tr-ko.db',
  brandColor: '#3949AB',
  privacyPolicyUrl: 'https://example.github.io/freelingo-tr-ko/privacy/',
  signingPropertyPrefix: 'FREELINGO_TR_KO_UPLOAD',
};

const problemsWith = (patch: Record<string, unknown>) => {
  try {
    parseLangPair({ ...valid, ...patch });
    return 'valid';
  } catch (e) {
    return (e as Error).message;
  }
};

describe('langpair.json', () => {
  it('is valid and exported unchanged', () => {
    expect(langPair).toEqual(raw);
  });

  it('accepts a well-formed pair', () => {
    expect(parseLangPair(valid)).toEqual(valid);
  });
});

describe('parseLangPair rejects', () => {
  it.each([
    ['a missing field', { appName: undefined }, 'appName'],
    ['an unknown field', { extra: 1 }, 'extra'],
    ['a language code that is not ISO 639', { targetLang: 'kor-KR' }, 'targetLang'],
    ['the same source and target', { targetLang: 'tr', pairId: 'tr-tr', ttsLocale: 'tr-TR' }, 'different'],
    ['a pairId that is not source-target', { pairId: 'ko-tr' }, 'pairId'],
    ['an invalid Android package', { packageName: 'com.freelingo.tr-ko' }, 'packageName'],
    ['a TTS locale of another language', { ttsLocale: 'en-US' }, 'ttsLocale'],
    ['a store title over 30 characters (Google Play limit)', { storeTitle: 'Freelingo: Korece Öğren Ücretsiz' }, 'storeTitle'],
    ['a slug with capitals', { slug: 'Freelingo-tr-ko' }, 'slug'],
    ['a database name without .db', { dbName: 'freelingo-tr-ko' }, 'dbName'],
    ['a brand color that is not #RRGGBB', { brandColor: 'teal' }, 'brandColor'],
    ['a privacy policy URL without https', { privacyPolicyUrl: 'http://example.org/privacy/' }, 'privacyPolicyUrl'],
    ['a signing prefix that is not a Gradle property name', { signingPropertyPrefix: 'freelingo-upload' }, 'signingPropertyPrefix'],
  ])('%s', (_name, patch, mention) => {
    expect(problemsWith(patch)).toContain(mention);
  });
});
