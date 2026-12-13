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

jest.mock('expo-speech', () => ({
  speak: jest.fn(),
  stop: jest.fn(async () => {}),
  getAvailableVoicesAsync: jest.fn(async () => []),
}));

const profile: Profile = {
  courseId: 'en-tr',
  createdAt: '2026-10-01T09:00:00.000Z',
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

const reading: Exercise = {
  id: 'en-tr.u01.l01.r01',
  type: 'reading',
  itemIds: ['item.hello', 'item.yes'],
  targetItemIds: ['item.hello'],
  title: 'Ali',
  paragraphs: [{ text: 'Hello! I am Ali. Yes, please.', translation: 'Merhaba! Ben Ali. Evet, lütfen.' }],
  questions: [
    { prompt: 'Onun adı ne?', choices: ['Ali', 'Can', 'Ayşe'], answerIndex: 0 },
    { prompt: 'Ne der?', choices: ['Hayır', 'Evet, lütfen', 'Hoşça kal'], answerIndex: 1 },
  ],
};

async function openLesson() {
  const files = validCourse();
  files.units['u01.json']!.lessons[0]!.exercises = [reading];
  await renderApp({ profile, course: buildCourse(files) });
  fireEvent.press(await screen.findByRole('button', { name: 'Ders 1, şimdi' }));
  await screen.findByText('Oku ve cevapla');
}

beforeEach(() => jest.mocked(Speech.speak).mockClear());

describe('reading (SPEC §6.12)', () => {
  it('shows the text, its meaning on request, reads it aloud, and checks every question', async () => {
    await openLesson();
    expect(screen.getByText('Hello! I am Ali. Yes, please.')).toBeOnTheScreen();
    expect(screen.queryByText('Merhaba! Ben Ali. Evet, lütfen.')).toBeNull();
    fireEvent.press(screen.getByRole('button', { name: 'Türkçesini göster' }));
    expect(screen.getByText('Merhaba! Ben Ali. Evet, lütfen.')).toBeOnTheScreen();

    fireEvent.press(screen.getByRole('button', { name: 'Metni dinle' }));
    await waitFor(() => expect(Speech.speak).toHaveBeenCalledWith('Hello! I am Ali. Yes, please.', expect.anything()));

    // Check stays off until every question has an answer.
    fireEvent.press(screen.getByRole('radio', { name: 'Ali' }));
    expect(screen.getByRole('button', { name: 'Kontrol et' })).toBeDisabled();
    fireEvent.press(screen.getByRole('radio', { name: 'Hayır' }));
    fireEvent.press(screen.getByRole('button', { name: 'Kontrol et' }));
    expect(await screen.findByText('Yanlış')).toBeOnTheScreen();
    expect(screen.getByText('Doğru cevaplanan sorular: 1/2')).toBeOnTheScreen();
    expect(screen.getByText('Doğru cevap: Ne der? → Evet, lütfen')).toBeOnTheScreen();
  });
});
