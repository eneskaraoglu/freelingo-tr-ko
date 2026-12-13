import type { CourseExercise } from '../../content/buildCourse';
import { gradeDialogue } from '../dialogue';

type Dialogue = Extract<CourseExercise, { type: 'dialogue' }>;

const d: Dialogue = {
  id: 'x',
  lessonId: 'l',
  type: 'dialogue',
  itemIds: ['item.a'],
  targetItemIds: ['item.a'],
  lines: [{ speaker: 'a', text: 'How are you?' }],
  choices: ['I am fine, thank you.', 'I am ten.', 'Goodbye!'],
  answerIndex: 0,
};

describe('dialogue (SPEC §6.11)', () => {
  it('is right when the chosen reply is the answer, and shows the reply when wrong', () => {
    expect(gradeDialogue(d, 0)).toEqual({ result: 'correct', usedHint: false, correctAnswer: 'I am fine, thank you.' });
    expect(gradeDialogue(d, 2)).toMatchObject({ result: 'wrong', correctAnswer: 'I am fine, thank you.' });
  });
});
