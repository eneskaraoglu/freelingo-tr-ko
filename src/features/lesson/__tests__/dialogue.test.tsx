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

const dialogue: Exercise = {
  id: 'en-tr.u01.l01.d01',
  type: 'dialogue',
  itemIds: ['item.hello', 'item.yes'],
  targetItemIds: ['item.yes'],
  lines: [
    { speaker: 'a', text: 'Hello!', translation: 'Merhaba!' },
    { speaker: 'b', text: 'Hello! Tea?', translation: 'Merhaba! Çay?' },
  ],
  choices: ['Yes, please.', 'Hello!', 'No, hello.'],
  answerIndex: 0,
};

async function openLesson() {
  const files = validCourse();
  files.units['u01.json']!.lessons[0]!.exercises = [dialogue];
  await renderApp({ profile, course: buildCourse(files) });
  fireEvent.press(await screen.findByRole('button', { name: 'Ders 1, şimdi' }));
  await screen.findByText('Konuşmayı tamamla');
}

beforeEach(() => jest.mocked(Speech.speak).mockClear());

describe('dialogue (SPEC §6.11)', () => {
  it('shows the conversation with its meaning, reads a line aloud on tap, and grades the chosen reply', async () => {
    await openLesson();
    expect(screen.getByText('Hello! Tea?')).toBeOnTheScreen();
    expect(screen.getByText('Merhaba! Çay?')).toBeOnTheScreen();

    fireEvent.press(screen.getByRole('button', { name: 'Dinle: Hello! Tea?' }));
    await waitFor(() => expect(Speech.speak).toHaveBeenCalledWith('Hello! Tea?', expect.anything()));

    fireEvent.press(screen.getByRole('radio', { name: 'No, hello.' }));
    fireEvent.press(screen.getByRole('button', { name: 'Kontrol et' }));
    expect(await screen.findByText('Yanlış')).toBeOnTheScreen();
    expect(screen.getByText('Doğru cevap: Yes, please.')).toBeOnTheScreen();
  });
});
