import type { CourseExercise } from '../../content/buildCourse';
import { targetAnswer } from '../spokenAnswer';

const base = { id: 'x', lessonId: 'l', itemIds: ['item.a'], targetItemIds: ['item.a'] };

describe('targetAnswer: what the feedback panel can read aloud (SPEC §8.4)', () => {
  it('is the target-language answer of an exercise answered in the target language', () => {
    const pick: CourseExercise = { ...base, type: 'selectMeaning', direction: 'toTarget', prompt: 'lütfen', choices: ['yes', 'please'], answerIndex: 1 };
    const tiles: CourseExercise = { ...base, type: 'wordBank', direction: 'toTarget', prompt: 'Evet, lütfen.', answer: 'Yes, please.', distractors: [] };
    const typed: CourseExercise = { ...base, type: 'typeAnswer', direction: 'toTarget', prompt: 'Merhaba!', answers: ['Hello!', 'Hi!'] };
    const heard: CourseExercise = { ...base, type: 'listenTap', answer: 'No, please.', distractors: [], slowAudio: true };
    expect(targetAnswer(pick)).toBe('please');
    expect(targetAnswer(tiles)).toBe('Yes, please.');
    expect(targetAnswer(typed)).toBe('Hello!');
    expect(targetAnswer(heard)).toBe('No, please.');
  });

  it('is the whole sentence of a fill-in-the-blank', () => {
    const blank: CourseExercise = { ...base, type: 'fillBlank', sentence: 'She ___ my sister.', answers: ['is'] };
    expect(targetAnswer(blank)).toBe('She is my sister.');
  });

  it('is null when the answer is in the source language: the target prompt has its own button', () => {
    const pick: CourseExercise = { ...base, type: 'selectMeaning', direction: 'toSource', prompt: 'please', choices: ['evet', 'lütfen'], answerIndex: 1 };
    const tiles: CourseExercise = { ...base, type: 'wordBank', direction: 'toSource', prompt: 'Yes, please.', answer: 'Evet, lütfen.', distractors: [] };
    const typed: CourseExercise = { ...base, type: 'typeAnswer', direction: 'toSource', prompt: 'Hello!', answers: ['Merhaba!'] };
    expect(targetAnswer(pick)).toBeNull();
    expect(targetAnswer(tiles)).toBeNull();
    expect(targetAnswer(typed)).toBeNull();
  });

  it('is null for exercises with many answers or their own audio', () => {
    const pairs: CourseExercise = { ...base, type: 'matchPairs', pairs: [{ itemId: 'item.a', target: 'yes', source: 'evet' }] };
    expect(targetAnswer(pairs)).toBeNull();
  });
});
