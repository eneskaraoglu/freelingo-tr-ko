import type { Exercise } from '../../content/schema';
import { gradeSelectMeaning } from '../selectMeaning';

const exercise = {
  id: 'e1',
  type: 'selectMeaning',
  itemIds: ['item.hello'],
  targetItemIds: ['item.hello'],
  direction: 'toSource',
  prompt: 'hello',
  choices: ['merhaba', 'evet', 'lütfen'],
  answerIndex: 0,
} as Extract<Exercise, { type: 'selectMeaning' }>;

describe('gradeSelectMeaning (SPEC §6.2)', () => {
  it('is correct when the chosen choice is the answer', () => {
    expect(gradeSelectMeaning(exercise, 0)).toEqual({ result: 'correct', usedHint: false, correctAnswer: 'merhaba' });
  });

  it('is wrong otherwise, and still gives the correct answer to show', () => {
    expect(gradeSelectMeaning(exercise, 2)).toEqual({ result: 'wrong', usedHint: false, correctAnswer: 'merhaba' });
  });
});
