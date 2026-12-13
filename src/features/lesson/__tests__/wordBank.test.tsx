/**
 * @jest-environment node
 */
import { fireEvent, screen } from '@testing-library/react-native';

import { renderApp } from '../../../app/__tests__/testApp';
import { buildCourse } from '../../../core/content/buildCourse';
import { validCourse } from '../../../core/content/__tests__/fixtures';
import type { Profile } from '../../../core/types';
import { listReviewLogForItem } from '../../../data/reviewLogRepo';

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

// Lesson 1 = one wordBank exercise.
function course() {
  const files = validCourse();
  const unit = files.units['u01.json']!;
  unit.lessons[0]!.newItemIds = ['item.hello', 'item.yes', 'item.please'];
  unit.lessons[1]!.newItemIds = ['item.no'];
  unit.lessons[0]!.exercises = [
    {
      id: 'en-tr.u01.l01.e01',
      type: 'wordBank',
      itemIds: ['item.yes', 'item.please'],
      targetItemIds: ['item.please'],
      direction: 'toTarget',
      prompt: 'Evet, lütfen.',
      answer: 'Yes, please.',
      distractors: ['hello', 'and'],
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

const bank = (word: string) => fireEvent.press(screen.getByRole('button', { name: `${word}, ekle` }));
const placed = (word: string) => fireEvent.press(screen.getByRole('button', { name: `${word}, çıkar` }));
const check = () => fireEvent.press(screen.getByRole('button', { name: 'Kontrol et' }));

describe('wordBank exercise', () => {
  it('builds the sentence from tiles and accepts the right order', async () => {
    await openLesson();
    expect(screen.getByText('Bu cümleyi çevir')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Kontrol et' })).toBeDisabled();

    bank('Yes');
    bank('please');
    expect(screen.getByRole('button', { name: 'Kontrol et' })).toBeEnabled();
    check();
    expect(await screen.findByText('Doğru!')).toBeOnTheScreen();
  });

  it('marks the wrong order as wrong and shows the correct sentence', async () => {
    await openLesson();
    bank('please');
    bank('Yes');
    check();
    expect(await screen.findByText('Yanlış')).toBeOnTheScreen();
    expect(screen.getByText('Doğru cevap: Yes, please.')).toBeOnTheScreen();
  });

  it('moves a placed tile back to the bank when tapped', async () => {
    await openLesson();
    bank('hello');
    placed('hello');
    expect(screen.getByRole('button', { name: 'hello, ekle' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Kontrol et' })).toBeDisabled();
  });

  it('shows a free hint when a prompt word is tapped, and the answer then counts as Hard', async () => {
    const { db } = await openLesson();
    fireEvent.press(screen.getByRole('button', { name: 'lütfen. ipucu' }));
    expect(await screen.findByText('lütfen = please')).toBeOnTheScreen();

    bank('Yes');
    bank('please');
    check();
    fireEvent.press(await screen.findByRole('button', { name: 'Devam' }));
    await screen.findByText('Ders tamamlandı!');

    expect(await listReviewLogForItem(db, 'item.please')).toEqual([
      expect.objectContaining({ rating: 2, usedHint: true, correct: true }),
    ]);
  });
});
