import { choiceStatus } from '../choiceStatus';

// After Check, the chosen answer is marked where it stands and the right
// one is revealed (SPEC §6.5). Nothing is marked before Check.
describe('choiceStatus', () => {
  it('marks nothing before the answer is checked', () => {
    expect(choiceStatus({ graded: false, value: 1, chosen: 1, correct: 1 })).toBeNull();
  });

  it('marks the right choice correct, whether or not it was chosen', () => {
    expect(choiceStatus({ graded: true, value: 0, chosen: 0, correct: 0 })).toBe('correct');
    expect(choiceStatus({ graded: true, value: 0, chosen: 2, correct: 0 })).toBe('correct');
  });

  it('marks a wrong pick wrong and leaves the other choices alone', () => {
    expect(choiceStatus({ graded: true, value: 2, chosen: 2, correct: 0 })).toBe('wrong');
    expect(choiceStatus({ graded: true, value: 1, chosen: 2, correct: 0 })).toBeNull();
  });

  it('works with string choices (fill in the blank)', () => {
    expect(choiceStatus({ graded: true, value: 'went', chosen: 'goed', correct: 'went' })).toBe('correct');
    expect(choiceStatus({ graded: true, value: 'goed', chosen: 'goed', correct: 'went' })).toBe('wrong');
  });
});
