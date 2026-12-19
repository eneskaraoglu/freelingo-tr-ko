/**
 * @jest-environment node
 */
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import * as Speech from 'expo-speech';

import { renderApp } from '../../../app/__tests__/testApp';
import { buildCourse } from '../../../core/content/buildCourse';
import { validCourse } from '../../../core/content/__tests__/fixtures';
import type { Exercise } from '../../../core/content/schema';
import type { Profile } from '../../../core/types';
import { langPair } from '../../../config/langPair';

jest.mock('expo-speech', () => ({
  speak: jest.fn(),
  stop: jest.fn(async () => {}),
  getAvailableVoicesAsync: jest.fn(async () => []),
}));
const speak = jest.mocked(Speech.speak);

const profile: Profile = {
  courseId: 'en-tr',
  createdAt: '2026-10-17T09:00:00.000Z',
  dailyGoal: 1,
  startingPoint: 'new',
  reminderEnabled: false,
  reminderTime: null,
  freezesHeld: 1,
  showStreak: true,
  speechRate: 'normal',
  soundEffects: false,
  reminderAsked: true,
  theme: 'system',
};

const base = { itemIds: ['item.yes', 'item.please'], targetItemIds: ['item.please'] };
const id = (n: number) => `en-tr.u01.l01.e0${n}`;

async function openLesson(exercises: Exercise[], overrides: Partial<Profile> = {}) {
  const files = validCourse();
  const unit = files.units['u01.json']!;
  unit.lessons[0]!.newItemIds = ['item.hello', 'item.yes', 'item.no', 'item.please'];
  unit.lessons[1]!.newItemIds = [];
  unit.lessons[0]!.exercises = exercises;
  await renderApp({ profile: { ...profile, ...overrides }, course: buildCourse(files) });
  fireEvent.press(await screen.findByRole('button', { name: 'Ders 1, şimdi' }));
  await screen.findByTestId('lesson-screen');
}

const press = (role: 'button' | 'radio', name: string) => fireEvent.press(screen.getByRole(role, { name }));
const spoke = (text: string, rate = 1) =>
  waitFor(() => expect(speak).toHaveBeenCalledWith(text, expect.objectContaining({ language: langPair.ttsLocale, rate })));
const check = () => press('button', 'Kontrol et');

beforeEach(() => speak.mockClear());

describe('hearing target-language words in every exercise (SPEC §8.4)', () => {
  describe('selectMeaning', () => {
    it('has a play button next to a target-language prompt', async () => {
      await openLesson([
        { ...base, id: id(1), type: 'selectMeaning', direction: 'toSource', prompt: 'please', choices: ['evet', 'lütfen'], answerIndex: 1 },
      ]);
      expect(speak).not.toHaveBeenCalled();
      press('button', 'Dinle: please');
      await spoke('please');
    });

    it('speaks a target-language choice when it is tapped, and has no button for a source prompt', async () => {
      await openLesson([
        { ...base, id: id(1), type: 'selectMeaning', direction: 'toTarget', prompt: 'lütfen', choices: ['yes', 'please'], answerIndex: 1 },
      ]);
      expect(screen.queryByRole('button', { name: 'Dinle: lütfen' })).toBeNull();
      press('radio', 'yes');
      await spoke('yes');
    });

    it('does not speak source-language choices', async () => {
      await openLesson([
        { ...base, id: id(1), type: 'selectMeaning', direction: 'toSource', prompt: 'please', choices: ['evet', 'lütfen'], answerIndex: 1 },
      ]);
      press('radio', 'evet');
      expect(speak).not.toHaveBeenCalled();
    });
  });

  it('matchPairs: speaks the target word of a pair, not the source one', async () => {
    await openLesson([
      {
        ...base,
        id: id(1),
        type: 'matchPairs',
        pairs: [
          { itemId: 'item.yes', target: 'yes', source: 'evet' },
          { itemId: 'item.please', target: 'please', source: 'lütfen' },
        ],
      },
    ]);
    press('button', 'please');
    await spoke('please');
    speak.mockClear();
    press('button', 'lütfen');
    expect(speak).not.toHaveBeenCalled();
  });

  describe('wordBank', () => {
    it('speaks a target-language tile when it is added, not when it is removed', async () => {
      await openLesson([
        { ...base, id: id(1), type: 'wordBank', direction: 'toTarget', prompt: 'Evet, lütfen.', answer: 'Yes, please.', distractors: ['hello'] },
      ]);
      expect(screen.queryByRole('button', { name: /^Dinle:/ })).toBeNull();
      press('button', 'please, ekle');
      await spoke('please');
      speak.mockClear();
      press('button', 'please, çıkar');
      expect(speak).not.toHaveBeenCalled();
    });

    it('has a play button for a target-language sentence and keeps source tiles silent', async () => {
      await openLesson([
        { ...base, id: id(1), type: 'wordBank', direction: 'toSource', prompt: 'Yes, please.', answer: 'Evet, lütfen.', distractors: ['merhaba'] },
      ]);
      press('button', 'Dinle: Yes, please.');
      await spoke('Yes, please.');
      speak.mockClear();
      press('button', 'lütfen, ekle');
      expect(speak).not.toHaveBeenCalled();
    });
  });

  it('typeAnswer: has a play button for a target-language prompt', async () => {
    await openLesson([{ ...base, id: id(1), type: 'typeAnswer', direction: 'toSource', prompt: 'Yes, please.', answers: ['Evet, lütfen.'] }]);
    press('button', 'Dinle: Yes, please.');
    await spoke('Yes, please.');
  });

  it('fillBlank: speaks the chosen word', async () => {
    await openLesson([
      { ...base, id: id(1), type: 'fillBlank', sentence: '___, please.', choices: ['Yes', 'Hello'], answers: ['Yes'] },
    ]);
    press('radio', 'Hello');
    await spoke('Hello');
  });

  describe('feedback panel', () => {
    it('reads the correct target-language answer after a wrong answer', async () => {
      await openLesson([
        { ...base, id: id(1), type: 'wordBank', direction: 'toTarget', prompt: 'Evet, lütfen.', answer: 'Yes, please.', distractors: ['hello'] },
      ]);
      press('button', 'hello, ekle');
      check();
      expect(await screen.findByText('Doğru cevap: Yes, please.')).toBeOnTheScreen();
      speak.mockClear();
      press('button', 'Dinle: Yes, please.');
      await spoke('Yes, please.');
    });

    it('offers the target-language answer after a right answer too', async () => {
      await openLesson([
        { ...base, id: id(1), type: 'fillBlank', sentence: '___, please.', choices: ['Yes', 'Hello'], answers: ['Yes'] },
      ]);
      press('radio', 'Yes');
      check();
      await screen.findByText('Doğru!');
      speak.mockClear();
      press('button', 'Dinle: Yes, please.');
      await spoke('Yes, please.');
    });

    it('has no play button when the answer is in the source language', async () => {
      await openLesson([
        { ...base, id: id(1), type: 'selectMeaning', direction: 'toSource', prompt: 'please', choices: ['evet', 'lütfen'], answerIndex: 1 },
      ]);
      press('radio', 'evet');
      check();
      await screen.findByText('Yanlış');
      // Only the prompt's own button.
      expect(screen.getAllByRole('button', { name: /^Dinle:/ })).toHaveLength(1);
    });
  });

  it('follows the speech speed setting', async () => {
    await openLesson(
      [{ ...base, id: id(1), type: 'selectMeaning', direction: 'toSource', prompt: 'please', choices: ['evet', 'lütfen'], answerIndex: 1 }],
      { speechRate: 'slow' },
    );
    press('button', 'Dinle: please');
    await spoke('please', 0.7);
  });
});
