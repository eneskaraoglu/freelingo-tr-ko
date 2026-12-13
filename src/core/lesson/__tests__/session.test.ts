import type { MemoryState } from '../../types';
import {
  accuracy,
  answerCurrent,
  createSession,
  currentExerciseId,
  isFinished,
  progress,
  removeUpcoming,
  wrongItemIds,
  type SessionExercise,
} from '../session';

const ex = (id: string, itemIds: string[], targetItemIds = itemIds): SessionExercise => ({ id, itemIds, targetItemIds });
const exercises = [ex('e1', ['item.a']), ex('e2', ['item.b']), ex('e3', ['item.a', 'item.c'], ['item.c'])];
const noState = (): MemoryState | undefined => undefined;
const right = { result: 'correct' as const, usedHint: false };
const wrong = { result: 'wrong' as const, usedHint: false };

describe('lesson session (SPEC §5.4, §3.3)', () => {
  it('plays the exercises in order', () => {
    let s = createSession(exercises);
    expect(currentExerciseId(s)).toBe('e1');
    s = answerCurrent(s, right, noState);
    expect(currentExerciseId(s)).toBe('e2');
  });

  it('brings a wrong exercise back once, at the end', () => {
    let s = createSession(exercises);
    s = answerCurrent(s, wrong, noState); // e1 wrong
    s = answerCurrent(s, right, noState); // e2
    s = answerCurrent(s, right, noState); // e3
    expect(currentExerciseId(s)).toBe('e1');
    s = answerCurrent(s, wrong, noState); // e1 wrong again: not re-queued a second time
    expect(isFinished(s)).toBe(true);
  });

  it('reports progress over the whole queue, including repeats', () => {
    let s = createSession(exercises);
    expect(progress(s)).toEqual({ done: 0, total: 3 });
    s = answerCurrent(s, wrong, noState);
    expect(progress(s)).toEqual({ done: 1, total: 4 });
  });

  it('counts accuracy on first attempts only', () => {
    let s = createSession(exercises);
    s = answerCurrent(s, wrong, noState);
    s = answerCurrent(s, right, noState);
    s = answerCurrent(s, right, noState);
    s = answerCurrent(s, right, noState); // repeat of e1, right this time
    expect(accuracy(s)).toBeCloseTo(2 / 3);
  });

  it('keeps the first rating per item, so a repeat does not change memory', () => {
    let s = createSession(exercises);
    s = answerCurrent(s, wrong, noState); // item.a → Again
    s = answerCurrent(s, right, noState); // item.b → Good
    s = answerCurrent(s, right, () => 'review'); // item.c → Good, item.a already rated
    s = answerCurrent(s, right, noState); // repeat of e1
    expect([...s.ratings].map(([itemId, r]) => [itemId, r.rating, r.exerciseId])).toEqual([
      ['item.a', 1, 'e1'],
      ['item.b', 3, 'e2'],
      ['item.c', 3, 'e3'],
    ]);
  });

  it('records per-item results when the exercise grades items separately (matchPairs)', () => {
    let s = createSession([ex('m1', ['item.a', 'item.b'])]);
    s = answerCurrent(
      s,
      { result: 'wrong', usedHint: false, itemResults: { 'item.a': 'correct', 'item.b': 'wrong' } },
      noState,
    );
    expect([...s.ratings].map(([id, r]) => [id, r.rating])).toEqual([
      ['item.a', 3],
      ['item.b', 1],
    ]);
  });

  it('removes the current and later matching exercises without rating them (SPEC §8.9 "can\'t listen now")', () => {
    let s = createSession([ex('e1', ['item.a']), ex('l1', ['item.b']), ex('e2', ['item.c']), ex('l2', ['item.d'])]);
    s = answerCurrent(s, right, noState); // e1
    s = removeUpcoming(s, (id) => id.startsWith('l'));
    expect(currentExerciseId(s)).toBe('e2');
    expect(progress(s)).toEqual({ done: 1, total: 2 });
    s = answerCurrent(s, right, noState);
    expect(isFinished(s)).toBe(true);
    expect([...s.ratings.keys()]).toEqual(['item.a', 'item.c']);
  });

  it('finishes immediately when there are no exercises', () => {
    expect(isFinished(createSession([]))).toBe(true);
  });

  it('a self-check (speaking) answer moves on without a rating, a result or a repeat (SPEC §6.9)', () => {
    let s = createSession(exercises);
    s = answerCurrent(s, { result: 'wrong', usedHint: false, selfCheck: 'retry' }, noState);
    s = answerCurrent(s, { result: 'correct', usedHint: false, selfCheck: 'good' }, noState);
    expect(currentExerciseId(s)).toBe('e3');
    expect(s.ratings.size).toBe(0);
    expect(s.firstResults.size).toBe(0);
    expect(progress(s)).toEqual({ done: 2, total: 3 });
    s = answerCurrent(s, right, noState);
    expect(isFinished(s)).toBe(true);
    expect(accuracy(s)).toBe(1);
  });
});

describe('wrongItemIds (SPEC §8.5 mistakes list)', () => {
  it('lists the items whose first answer was wrong, in answer order, each once', () => {
    let s = createSession(exercises);
    s = answerCurrent(s, wrong, noState); // e1: item.a wrong
    s = answerCurrent(s, right, noState); // e2: item.b right
    s = answerCurrent(s, wrong, noState); // e3: item.c wrong (item.a already rated)
    s = answerCurrent(s, right, noState); // e1 again: does not change the list
    s = answerCurrent(s, right, noState); // e3 again
    expect(wrongItemIds(s)).toEqual(['item.a', 'item.c']);
  });

  it('is empty when every first answer was right', () => {
    let s = createSession(exercises);
    exercises.forEach(() => { s = answerCurrent(s, right, noState); });
    expect(wrongItemIds(s)).toEqual([]);
  });
});
