import { langPair } from '../../config/langPair';
import { t } from '../index';
import { trStrings } from '../tr';

const forPair = (targetLang: string) => trStrings({ appName: 'Freelingo', targetLang });

describe('Turkish interface text', () => {
  it('is the catalog of the source language, built for this pair', () => {
    expect(langPair.sourceLang).toBe('tr');
    // Functions are rebuilt per call, so compare the texts.
    expect(JSON.stringify(t)).toBe(JSON.stringify(trStrings(langPair)));
    expect(t.lesson.correctAnswer('x')).toBe(trStrings(langPair).lesson.correctAnswer('x'));
  });

  it('uses the app name from langpair.json', () => {
    expect(t.appName).toBe(langPair.appName);
    expect(t.reminders.title).toBe(langPair.appName);
  });

  it('names Korean with the right Turkish forms', () => {
    const ko = forPair('ko');
    expect(ko.welcome.tagline).toBe('Ücretsiz Korece öğren');
    expect(ko.lesson.selectMeaning['toTarget']).toBe('Korecesi hangisi?');
    expect(ko.lesson.typeAnswer['toTarget']).toBe('Bunu Korece yaz');
    expect(ko.reminders.messages).toContain('Birkaç dakikalık Korece için güzel bir zaman.');
    expect(ko.reminders.messages).toContain('Korece pratiği için birkaç dakikan var mı?');
  });

  it('names English the same way, so the tr -> en texts stay as they were', () => {
    const en = forPair('en');
    expect(en.welcome.tagline).toBe('Ücretsiz İngilizce öğren');
    expect(en.lesson.selectMeaning['toTarget']).toBe('İngilizcesi hangisi?');
    expect(en.lesson.typeAnswer['toTarget']).toBe('Bunu İngilizce yaz');
  });

  it('names the other Freelingo target languages too (same table as the sibling pairs)', () => {
    expect(forPair('de').welcome.tagline).toBe('Ücretsiz Almanca öğren');
    expect(forPair('es').lesson.selectMeaning['toTarget']).toBe('İspanyolcası hangisi?');
    expect(forPair('ja').lesson.typeAnswer['toTarget']).toBe('Bunu Japonca yaz');
    expect(forPair('zh').lesson.selectMeaning['toTarget']).toBe('Çincesi hangisi?');
  });

  it('never names another target language', () => {
    expect(JSON.stringify(forPair('ko'))).not.toMatch(/İngilizce|Almanca|English/);
  });

  it('refuses a target language without Turkish names', () => {
    expect(() => forPair('xx')).toThrow('No Turkish name for the language "xx"');
  });
});
