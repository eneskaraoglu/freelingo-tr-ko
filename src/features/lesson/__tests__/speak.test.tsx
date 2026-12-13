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

const speak = (n: number, text: string, translation?: string): Exercise => ({
  id: `en-tr.u01.l01.s0${n}`,
  type: 'speak',
  itemIds: ['item.hello'],
  targetItemIds: ['item.hello'],
  text,
  ...(translation ? { translation } : {}),
});

// Lesson 1 = speak "Hello!", the selectMeaning "hello", speak "Yes, please."
function course() {
  const files = validCourse();
  const lesson = files.units['u01.json']!.lessons[0]!;
  lesson.exercises = [speak(1, 'Hello!', 'Merhaba!'), lesson.exercises[0]!, speak(2, 'Yes, please.')];
  return buildCourse(files);
}

async function openLesson1() {
  const app = await renderApp({ profile, course: course() });
  fireEvent.press(await screen.findByRole('button', { name: 'Ders 1, şimdi' }));
  await screen.findByText('Sesli söyle');
  return app;
}

const answerHelloRight = async () => {
  fireEvent.press(await screen.findByRole('radio', { name: 'merhaba' }));
  fireEvent.press(screen.getByRole('button', { name: 'Kontrol et' }));
  fireEvent.press(await screen.findByRole('button', { name: 'Devam' }));
};

beforeEach(() => jest.mocked(Speech.speak).mockClear());

describe('"Sesli söyle" speaking exercise with self-check (SPEC §6.9)', () => {
  it('shows the sentence and its meaning; rating buttons appear after hearing the model', async () => {
    await openLesson1();
    expect(screen.getByText('Hello!')).toBeOnTheScreen();
    expect(screen.getByText('Merhaba!')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Doğru söyledim' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Kontrol et' })).toBeNull();

    fireEvent.press(screen.getByRole('button', { name: 'Doğrusunu dinle' }));
    const saidRight = await screen.findByRole('button', { name: 'Doğru söyledim' });
    await waitFor(() => expect(Speech.speak).toHaveBeenCalledWith('Hello!', expect.anything()));
    fireEvent.press(saidRight);
    expect(await screen.findByText('Harika!')).toBeOnTheScreen();
    fireEvent.press(screen.getByRole('button', { name: 'Devam' }));
    expect(await screen.findByRole('radio', { name: 'merhaba' })).toBeOnTheScreen();
  });

  it('"Tekrar denemeliyim" is answered kindly, never repeated and does not lower accuracy', async () => {
    await openLesson1();
    fireEvent.press(screen.getByRole('button', { name: 'Doğrusunu dinle' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Tekrar denemeliyim' }));
    expect(await screen.findByText(/Sorun değil/)).toBeOnTheScreen();
    expect(screen.queryByText('Yanlış')).toBeNull();
    fireEvent.press(screen.getByRole('button', { name: 'Devam' }));
    await answerHelloRight();
    fireEvent.press(screen.getByRole('button', { name: 'Doğrusunu dinle' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Tekrar denemeliyim' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Devam' }));
    expect(await screen.findByText('Ders tamamlandı!')).toBeOnTheScreen();
    expect(screen.getByText('Doğruluk: %100')).toBeOnTheScreen();
  });

  it('"Şimdi konuşamıyorum" skips speaking now and in lessons started in the next 15 minutes', async () => {
    await openLesson1();
    fireEvent.press(screen.getByRole('button', { name: 'Şimdi konuşamıyorum' }));
    await answerHelloRight();
    expect(await screen.findByText('Ders tamamlandı!')).toBeOnTheScreen();

    fireEvent.press(await screen.findByRole('button', { name: 'Derslere dön' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Ders 1, tamamlandı' }));
    expect(await screen.findByRole('radio', { name: 'merhaba' })).toBeOnTheScreen();
    expect(screen.queryByText('Sesli söyle')).toBeNull();
  });
});
