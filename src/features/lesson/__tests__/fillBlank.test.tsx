/**
 * @jest-environment node
 */
import { fireEvent, screen } from '@testing-library/react-native';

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

const choose: Exercise = {
  id: 'en-tr.u01.l01.f01',
  type: 'fillBlank',
  itemIds: ['item.yes'],
  targetItemIds: ['item.yes'],
  sentence: '___, please.',
  translation: 'Evet, lütfen.',
  choices: ['Yes', 'No', 'Hello'],
  answers: ['Yes'],
};
const typed: Exercise = {
  id: 'en-tr.u01.l01.f02',
  type: 'fillBlank',
  itemIds: ['item.hello'],
  targetItemIds: ['item.hello'],
  sentence: '___, Ali!',
  answers: ['Hello', 'Hi'],
};

async function openLesson() {
  const files = validCourse();
  files.units['u01.json']!.lessons[0]!.exercises = [choose, typed];
  await renderApp({ profile, course: buildCourse(files) });
  fireEvent.press(await screen.findByRole('button', { name: 'Ders 1, şimdi' }));
  await screen.findByText('Boşluğu doldur');
}

describe('fill in the blank (SPEC §6.10)', () => {
  it('shows the sentence with a blank and its meaning; a wrong choice shows the whole sentence', async () => {
    await openLesson();
    expect(screen.getByText('____, please.')).toBeOnTheScreen();
    expect(screen.getByText('Evet, lütfen.')).toBeOnTheScreen();
    fireEvent.press(screen.getByRole('radio', { name: 'No' }));
    expect(screen.getByText('No, please.')).toBeOnTheScreen(); // the choice fills the blank
    fireEvent.press(screen.getByRole('button', { name: 'Kontrol et' }));
    expect(await screen.findByText('Yanlış')).toBeOnTheScreen();
    expect(screen.getByText('Doğru cevap: Yes, please.')).toBeOnTheScreen();
  });

  it('accepts any typed answer for a blank without choices', async () => {
    await openLesson();
    fireEvent.press(screen.getByRole('radio', { name: 'Yes' }));
    fireEvent.press(screen.getByRole('button', { name: 'Kontrol et' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Devam' }));
    fireEvent.changeText(await screen.findByLabelText('Boşluğa yaz'), 'hi');
    fireEvent.press(screen.getByRole('button', { name: 'Kontrol et' }));
    expect(await screen.findByText('Doğru!')).toBeOnTheScreen();
  });
});
