import { en } from '../../../lang/en';
import { tr } from '../../../lang/tr';
import { normalizeAnswer } from '../normalize';

describe('normalizeAnswer (SPEC §6.3)', () => {
  it.each([
    ['Hello!', 'hello'],
    ['  I   am   fine.  ', 'i am fine'],
    ['Yes, please.', 'yes please'],
    ['“Hello” (Ali)', 'hello ali'],
    ['well-known — really', 'well known really'],
  ])('en: %j → %j', (input, expected) => {
    expect(normalizeAnswer(input, en)).toBe(expected);
  });

  it('turns curly apostrophes into straight ones and keeps them inside words', () => {
    expect(normalizeAnswer('Ali’nin kitabı', tr)).toBe("ali'nin kitabı");
  });

  it.each([
    ["I'm fine.", 'i am fine'],
    ['I’m fine.', 'i am fine'],
    ["Don't go", 'do not go'],
    ["It's a cat", 'it is a cat'],
    ["I can't", 'i cannot'],
    ['I can not', 'i cannot'],
    ["They're here", 'they are here'],
  ])('en: expands contractions %j → %j', (input, expected) => {
    expect(normalizeAnswer(input, en)).toBe(expected);
  });

  it('uses Turkish casing rules for Turkish answers', () => {
    expect(normalizeAnswer('IŞIK', tr)).toBe('ışık');
    expect(normalizeAnswer('İYİYİM', tr)).toBe('iyiyim');
  });

  it('does not expand contractions in Turkish', () => {
    expect(normalizeAnswer("Ali'nin", tr)).toBe("ali'nin");
  });

  it('applies Unicode NFC so composed and decomposed letters match', () => {
    const decomposed = 'güle güle'; // ü as u + combining diaeresis
    expect(normalizeAnswer(decomposed, tr)).toBe(normalizeAnswer('güle güle', tr));
  });
});
