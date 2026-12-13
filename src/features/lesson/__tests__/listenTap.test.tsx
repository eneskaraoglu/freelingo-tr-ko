/**
 * @jest-environment node
 */
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import * as Speech from 'expo-speech';

import { renderApp } from '../../../app/__tests__/testApp';
import { langPair } from '../../../config/langPair';
import { buildCourse } from '../../../core/content/buildCourse';
import { validCourse } from '../../../core/content/__tests__/fixtures';
import type { Profile } from '../../../core/types';
import { getLessonProgress } from '../../../data/lessonProgressRepo';
import { getMemory } from '../../../data/memoryRepo';

jest.mock('expo-speech', () => ({
  speak: jest.fn(),
  stop: jest.fn(async () => {}),
  getAvailableVoicesAsync: jest.fn(async () => [
    { identifier: 'en-us-x-sfg-network', language: 'en-US' },
    { identifier: 'en-us-x-tpf-local', language: 'en-US' },
    { identifier: 'ko-kr-x-kod-network', language: 'ko-KR' },
    { identifier: 'ko-kr-x-ism-local', language: 'ko-KR' },
  ]),
}));
const speak = Speech.speak as jest.Mock;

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
  soundEffects: true,
  reminderAsked: true,
  theme: 'system',
};

// Lesson 1 = one listenTap exercise, then one selectMeaning.
function course() {
  const files = validCourse();
  const unit = files.units['u01.json']!;
  unit.lessons[0]!.newItemIds = ['item.hello', 'item.yes', 'item.no', 'item.please'];
  unit.lessons[1]!.newItemIds = [];
  unit.lessons[0]!.exercises = [
    {
      id: 'en-tr.u01.l01.e01',
      type: 'listenTap',
      itemIds: ['item.no', 'item.please'],
      targetItemIds: ['item.no'],
      answer: 'No, please.',
      distractors: ['yes', 'hello'],
      slowAudio: true,
    },
    {
      id: 'en-tr.u01.l01.e02',
      type: 'selectMeaning',
      itemIds: ['item.hello'],
      targetItemIds: ['item.hello'],
      direction: 'toSource',
      prompt: 'hello',
      choices: ['merhaba', 'evet', 'lütfen'],
      answerIndex: 0,
    },
  ];
  return buildCourse(files);
}

async function openLesson() {
  const app = await renderApp({ profile, course: course() });
  fireEvent.press(await screen.findByRole('button', { name: 'Ders 1, şimdi' }));
  await screen.findByTestId('lesson-screen');
  return app;
}

beforeEach(() => speak.mockClear());

describe('listenTap exercise', () => {
  it('plays the sentence on open with an offline voice of the pair’s TTS locale', async () => {
    await openLesson();
    await waitFor(() =>
      expect(speak).toHaveBeenCalledWith('No, please.', expect.objectContaining({ language: langPair.ttsLocale, voice: 'ko-kr-x-ism-local', rate: 1 })),
    );
  });

  it('replays at normal and slow speed', async () => {
    await openLesson();
    await waitFor(() => expect(speak).toHaveBeenCalled());
    speak.mockClear();
    fireEvent.press(screen.getByRole('button', { name: 'Cümleyi dinle' }));
    fireEvent.press(screen.getByRole('button', { name: 'Yavaş dinle' }));
    await waitFor(() => expect(speak).toHaveBeenCalledTimes(2));
    expect(speak.mock.calls[0][1]).toMatchObject({ rate: 1 });
    expect(speak.mock.calls[1][1]).toMatchObject({ rate: 0.6 });
  });

  it('is graded by the tiles the learner builds', async () => {
    await openLesson();
    fireEvent.press(screen.getByRole('button', { name: 'No, ekle' }));
    fireEvent.press(screen.getByRole('button', { name: 'please, ekle' }));
    fireEvent.press(screen.getByRole('button', { name: 'Kontrol et' }));
    expect(await screen.findByText('Doğru!')).toBeOnTheScreen();
    expect(screen.getByText('Doğru cevap: No, please.')).toBeOnTheScreen();
  });

  it('"can\'t listen now" skips the exercise without a rating', async () => {
    const { db } = await openLesson();
    fireEvent.press(screen.getByRole('button', { name: 'Şimdi dinleyemiyorum' }));
    // Next exercise is the selectMeaning one.
    fireEvent.press(await screen.findByRole('radio', { name: 'merhaba' }));
    fireEvent.press(screen.getByRole('button', { name: 'Kontrol et' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Devam' }));
    await screen.findByText('Ders tamamlandı!');

    expect(await getLessonProgress(db, 'en-tr.u01.l01')).toMatchObject({ bestAccuracy: 1 });
    expect(await getMemory(db, 'item.no')).toMatchObject({ state: 'new', reps: 0 });
  });
});
