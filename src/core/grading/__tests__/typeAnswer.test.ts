import { en } from '../../../lang/en';
import { tr } from '../../../lang/tr';
import type { Exercise } from '../../content/schema';
import { gradeTypeAnswer } from '../typeAnswer';

type TypeAnswer = Extract<Exercise, { type: 'typeAnswer' }>;

const toEnglish = (answers: string[]): TypeAnswer => ({
  id: 't1',
  type: 'typeAnswer',
  itemIds: ['item.x'],
  targetItemIds: ['item.x'],
  direction: 'toTarget',
  prompt: '…',
  answers,
});
const toTurkish = (answers: string[]): TypeAnswer => ({ ...toEnglish(answers), direction: 'toSource' });

// Words the course teaches, used to refuse a "typo" that is really another word.
const courseWords = { target: new Set(['form', 'from', 'thank', 'you', 'fine', 'like', 'likes', 'house', 'horse']), source: new Set(['ev', 'iyi']) };
const grade = (ex: TypeAnswer, typed: string, usedHint = false) => gradeTypeAnswer(ex, typed, { courseWords, usedHint, languages: { source: tr, target: en } });

describe('gradeTypeAnswer (SPEC §6.3, §6.4)', () => {
  it('accepts any accepted answer after normalization', () => {
    const ex = toEnglish(['I am fine.', 'I feel fine.']);
    expect(grade(ex, "i'm FINE")).toMatchObject({ result: 'correct', correctAnswer: 'I am fine.' });
    expect(grade(ex, 'I feel fine')).toMatchObject({ result: 'correct' });
  });

  it('is wrong for a different answer, and shows the canonical answer', () => {
    expect(grade(toEnglish(['I am fine.']), 'You are fine')).toMatchObject({ result: 'wrong', correctAnswer: 'I am fine.' });
  });

  it('accepts one edit in a word of 5+ letters as a typo and shows the fix', () => {
    expect(grade(toEnglish(['Thank you.']), 'Thnak you')).toEqual({
      result: 'correctWithTypo',
      usedHint: false,
      correctAnswer: 'Thank you.',
      fixedAnswer: 'Thank you.',
      typoWords: ['thank'],
    });
  });

  it('does not accept a typo in a word shorter than 5 letters', () => {
    expect(grade(toEnglish(['I am fine.']), 'I am fien').result).toBe('wrong');
  });

  it('does not accept two edits in one word', () => {
    expect(grade(toEnglish(['Thank you.']), 'Thnka you').result).toBe('wrong');
  });

  it('accepts at most 2 typo words', () => {
    const ex = toEnglish(['Hello there, beautiful morning.']);
    expect(grade(ex, 'Helo there, beautifl morning').result).toBe('correctWithTypo');
    expect(grade(ex, 'Helo thre, beautifl mornng').result).toBe('wrong');
  });

  it('never accepts a "typo" that forms another course word (form/from, house/horse)', () => {
    expect(grade(toEnglish(['It is from Ali.']), 'It is form Ali').result).toBe('wrong');
    expect(grade(toEnglish(['a house']), 'a horse').result).toBe('wrong');
  });

  it('is strict on a final -s (third person -s is a learning target)', () => {
    expect(grade(toEnglish(['She likes tea.']), 'She like tea').result).toBe('wrong');
    expect(grade(toEnglish(['They watch films.']), 'They watches films').result).toBe('wrong');
  });

  it('is strict on articles and pronouns', () => {
    expect(grade(toEnglish(['an apple']), 'a apple').result).toBe('wrong');
    expect(grade(toEnglish(['He is here.']), 'She is here').result).toBe('wrong');
  });

  it('is strict on word order', () => {
    expect(grade(toEnglish(['I am fine.']), 'Am I fine').result).toBe('wrong');
  });

  it('accepts Turkish answers typed without Turkish letters, with a notice (not a typo)', () => {
    expect(grade(toTurkish(['teşekkürler', 'sağ ol']), 'tesekkurler')).toEqual({
      result: 'correct',
      usedHint: false,
      correctAnswer: 'teşekkürler',
      asciiFallback: true,
    });
    expect(grade(toTurkish(['hoşça kal']), 'HOSCA KAL').asciiFallback).toBe(true);
  });

  it('combines the Turkish-letter fallback with one typo', () => {
    expect(grade(toTurkish(['teşekkürler']), 'tesekurler')).toMatchObject({ result: 'correctWithTypo', asciiFallback: true });
  });

  it('marks hinted answers so the rating becomes Hard', () => {
    expect(grade(toEnglish(['Thank you.']), 'thank you', true)).toMatchObject({ result: 'correct', usedHint: true });
  });

  it('is wrong for an empty answer', () => {
    expect(grade(toEnglish(['Yes.']), '   ').result).toBe('wrong');
  });
});
