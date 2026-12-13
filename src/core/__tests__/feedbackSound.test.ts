import { soundFor } from '../feedbackSound';

describe('soundFor (SPEC §6.5 sounds)', () => {
  it('plays the bright sound for a clean first-try answer', () => {
    expect(soundFor({ result: 'correct', usedHint: false })).toBe('correct');
  });

  it('plays the soft sound for a typo or a hint', () => {
    expect(soundFor({ result: 'correctWithTypo', usedHint: false })).toBe('correctSoft');
    expect(soundFor({ result: 'correct', usedHint: true })).toBe('correctSoft');
  });

  it('plays the low sound for a wrong answer', () => {
    expect(soundFor({ result: 'wrong', usedHint: false })).toBe('wrong');
  });

  it('stays silent for a speaking self-check', () => {
    expect(soundFor({ result: 'correct', usedHint: false, selfCheck: 'good' })).toBeNull();
    expect(soundFor({ result: 'wrong', usedHint: false, selfCheck: 'retry' })).toBeNull();
  });
});
