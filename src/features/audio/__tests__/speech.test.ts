import * as Speech from 'expo-speech';

import { langPair } from '../../../config/langPair';
import { speakTarget } from '../speech';

jest.mock('expo-speech', () => ({
  speak: jest.fn(),
  stop: jest.fn(async () => {}),
  getAvailableVoicesAsync: jest.fn(async () => [
    { identifier: 'en-us-x-tpf-local', language: 'en-US' },
    { identifier: 'ko-kr-x-kod-network', language: 'ko-KR' },
    { identifier: 'ko-kr-x-ism-local', language: 'ko-KR' },
  ]),
}));

// Target-language speech uses the pair's TTS locale (langpair.json), never a
// hard-coded language (docs/spikes/tts.md, plan §4.6).
describe('speakTarget', () => {
  it('speaks with the TTS locale of the pair and prefers an offline voice of it', async () => {
    await speakTarget('안녕하세요', 0.7);
    expect(Speech.speak).toHaveBeenCalledWith('안녕하세요', {
      language: langPair.ttsLocale,
      rate: 0.7,
      voice: 'ko-kr-x-ism-local',
    });
  });

  it('stops what is playing before it speaks', async () => {
    await speakTarget('네', 1);
    expect(Speech.stop).toHaveBeenCalled();
  });
});
