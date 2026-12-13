import { en } from '../../../lang/en';
import { tr } from '../../../lang/tr';
import type { Exercise } from '../../content/schema';
import { gradeTiles, tileWords } from '../tiles';

type WordBank = Extract<Exercise, { type: 'wordBank' }>;

const exercise: WordBank = {
  id: 'w1',
  type: 'wordBank',
  itemIds: ['item.yes', 'item.please'],
  targetItemIds: ['item.please'],
  direction: 'toTarget',
  prompt: 'Evet, lütfen.',
  answer: 'Yes, please.',
  distractors: ['no', 'hello'],
};

describe('tileWords', () => {
  it('splits an answer into word tiles without surrounding punctuation', () => {
    expect(tileWords('Yes, please.')).toEqual(['Yes', 'please']);
    expect(tileWords("I'm fine, thank you!")).toEqual(["I'm", 'fine', 'thank', 'you']);
    expect(tileWords('Merhaba, ben iyiyim.')).toEqual(['Merhaba', 'ben', 'iyiyim']);
  });
});

describe('gradeTiles (SPEC §6.2: tile sequence equals the canonical answer)', () => {
  it('is correct for the right words in the right order, whatever the case', () => {
    expect(gradeTiles(exercise.answer, en, ['yes', 'please'], false)).toEqual({
      result: 'correct',
      usedHint: false,
      correctAnswer: 'Yes, please.',
    });
  });

  it('is wrong for the right words in the wrong order (word order is strict, §6.4)', () => {
    expect(gradeTiles(exercise.answer, en, ['please', 'Yes'], false).result).toBe('wrong');
  });

  it('is wrong with a missing or extra word', () => {
    expect(gradeTiles(exercise.answer, en, ['Yes'], false).result).toBe('wrong');
    expect(gradeTiles(exercise.answer, en, ['Yes', 'please', 'no'], false).result).toBe('wrong');
  });

  it('passes the hint flag through so the rating becomes Hard', () => {
    expect(gradeTiles(exercise.answer, en, ['Yes', 'please'], true).usedHint).toBe(true);
  });

  it('uses Turkish casing for Turkish answers', () => {
    expect(gradeTiles('İyiyim.', tr, ['iyiyim'], false).result).toBe('correct');
  });
});
