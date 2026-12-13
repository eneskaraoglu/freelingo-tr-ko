import { pickVoice, speechRate } from '../voice';

const voice = (identifier: string, language: string) => ({ identifier, language });

describe('pickVoice (docs/spikes/tts.md)', () => {
  it('prefers an offline ("-local") voice for the language', () => {
    expect(
      pickVoice(
        [voice('en-us-x-sfg-network', 'en-US'), voice('en-us-x-tpf-local', 'en-US'), voice('tr-tr-x-tmc-local', 'tr-TR')],
        'en-US',
      ),
    ).toBe('en-us-x-tpf-local');
  });

  it('falls back to any voice of the language', () => {
    expect(pickVoice([voice('en-us-x-sfg-network', 'en-US')], 'en-US')).toBe('en-us-x-sfg-network');
  });

  it('matches the language code case-insensitively and with _ or -', () => {
    expect(pickVoice([voice('v1', 'en_us')], 'en-US')).toBe('v1');
  });

  it('returns undefined when there is no voice for the language', () => {
    expect(pickVoice([voice('tr-tr-x-tmc-local', 'tr-TR')], 'en-US')).toBeUndefined();
  });
});

describe('speechRate (SPEC §8.4, §8.8)', () => {
  it('uses 1.0 normally and 0.7 for the slow setting; the slow button is slower still', () => {
    expect(speechRate('normal', false)).toBe(1);
    expect(speechRate('slow', false)).toBe(0.7);
    expect(speechRate('normal', true)).toBe(0.6);
    expect(speechRate('slow', true)).toBe(0.6);
  });
});
