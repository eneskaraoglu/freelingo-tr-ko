import { en } from '../../../lang/en';
import { tr } from '../../../lang/tr';
import type { CourseExercise } from '../../content/buildCourse';
import { filledSentence, gradeFillBlank } from '../fillBlank';

type FillBlank = Extract<CourseExercise, { type: 'fillBlank' }>;

const base = { id: 'x', lessonId: 'l', itemIds: ['item.a'], targetItemIds: ['item.a'], type: 'fillBlank' as const };
const choose: FillBlank = { ...base, sentence: 'This is ___ old door.', translation: 'Bu eski bir kapı.', choices: ['a', 'an', 'the'], answers: ['an'] };
const type: FillBlank = { ...base, sentence: 'She ___ my sister.', answers: ['is'] };
const words = { courseWords: { source: new Set<string>(), target: new Set<string>() }, usedHint: false, languages: { source: tr, target: en } };

describe('fill in the blank (SPEC §6.10)', () => {
  it('fills the blank with an answer', () => {
    expect(filledSentence(choose)).toBe('This is an old door.');
  });

  it('grades a chosen word, showing the whole sentence when wrong', () => {
    expect(gradeFillBlank(choose, { choice: 'an' }, words)).toMatchObject({ result: 'correct' });
    expect(gradeFillBlank(choose, { choice: 'a' }, words)).toMatchObject({ result: 'wrong', correctAnswer: 'This is an old door.' });
  });

  it('grades a typed word like typed answers: case, spaces and typos in longer words', () => {
    expect(gradeFillBlank(type, { text: ' Is ' }, words)).toMatchObject({ result: 'correct' });
    expect(gradeFillBlank(type, { text: 'are' }, words)).toMatchObject({ result: 'wrong', correctAnswer: 'She is my sister.' });
    const long: FillBlank = { ...base, sentence: 'My ___ is big.', answers: ['kitchen'] };
    expect(gradeFillBlank(long, { text: 'kitchn' }, words)).toMatchObject({ result: 'correctWithTypo', fixedAnswer: 'My kitchen is big.' });
  });
});
