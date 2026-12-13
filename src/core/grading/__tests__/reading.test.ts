import type { CourseExercise } from '../../content/buildCourse';
import { gradeReading } from '../reading';

type Reading = Extract<CourseExercise, { type: 'reading' }>;

const r: Reading = {
  id: 'x',
  lessonId: 'l',
  type: 'reading',
  itemIds: ['item.a'],
  targetItemIds: ['item.a'],
  title: 'Ali',
  paragraphs: [{ text: 'Ali is ten. He has a cat.', translation: 'Ali on yaşında. Bir kedisi var.' }],
  questions: [
    { prompt: 'Ali kaç yaşında?', choices: ['ten', 'two', 'twenty'], answerIndex: 0 },
    { prompt: 'Ali’nin neyi var?', choices: ['a dog', 'a cat', 'a bag'], answerIndex: 1 },
  ],
};

describe('reading (SPEC §6.12)', () => {
  it('is right when every question is answered right', () => {
    expect(gradeReading(r, [0, 1])).toMatchObject({ result: 'correct', questionsRight: '2/2' });
  });

  it('is wrong otherwise, and shows the right answer to each missed question', () => {
    expect(gradeReading(r, [0, 2])).toMatchObject({ result: 'wrong', questionsRight: '1/2', correctAnswer: 'Ali’nin neyi var? → a cat' });
  });
});
