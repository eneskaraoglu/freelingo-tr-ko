/**
 * @jest-environment node
 */
import { fireEvent, screen } from '@testing-library/react-native';

import { renderApp } from '../../../app/__tests__/testApp';
import { buildCourse } from '../../../core/content/buildCourse';
import { validCourse } from '../../../core/content/__tests__/fixtures';
import type { Profile } from '../../../core/types';
import { getMemory } from '../../../data/memoryRepo';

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

// Lesson 1 = one matchPairs exercise over its four items.
function course() {
  const files = validCourse();
  const unit = files.units['u01.json']!;
  unit.lessons[0]!.newItemIds = ['item.hello', 'item.yes', 'item.no', 'item.please'];
  unit.lessons[1]!.newItemIds = [];
  unit.lessons[0]!.exercises = [
    {
      id: 'en-tr.u01.l01.e01',
      type: 'matchPairs',
      itemIds: ['item.hello', 'item.yes', 'item.no', 'item.please'],
      targetItemIds: ['item.hello', 'item.yes', 'item.no', 'item.please'],
      pairs: [
        { itemId: 'item.hello', target: 'hello', source: 'merhaba' },
        { itemId: 'item.yes', target: 'yes', source: 'evet' },
        { itemId: 'item.no', target: 'no', source: 'hayır' },
        { itemId: 'item.please', target: 'please', source: 'lütfen' },
      ],
    },
  ];
  return buildCourse(files);
}

const tap = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const pair = (en: string, tr: string) => {
  tap(en);
  tap(tr);
};

async function openLesson() {
  const app = await renderApp({ profile, course: course() });
  fireEvent.press(await screen.findByRole('button', { name: 'Ders 1, şimdi' }));
  await screen.findByTestId('lesson-screen');
  return app;
}

describe('matchPairs exercise', () => {
  it('shows both columns and enables Check once every pair is matched', async () => {
    await openLesson();
    expect(screen.getByText('Eşleştir')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Kontrol et' })).toBeDisabled();

    pair('hello', 'merhaba');
    expect(screen.getByRole('button', { name: 'hello, eşleşti' })).toBeDisabled();
    pair('yes', 'evet');
    pair('no', 'hayır');
    expect(screen.getByRole('button', { name: 'Kontrol et' })).toBeDisabled();
    pair('please', 'lütfen');
    expect(screen.getByRole('button', { name: 'Kontrol et' })).toBeEnabled();

    fireEvent.press(screen.getByRole('button', { name: 'Kontrol et' }));
    expect(await screen.findByText('Doğru!')).toBeOnTheScreen();
    expect(screen.getByText('İlk denemede doğru çiftler: 4/4')).toBeOnTheScreen();
  });

  it('rates mismatched words Again and the others Good', async () => {
    const { db } = await openLesson();
    pair('hello', 'evet'); // mismatch: hello and yes
    pair('hello', 'merhaba');
    pair('yes', 'evet');
    pair('no', 'hayır');
    pair('please', 'lütfen');
    fireEvent.press(screen.getByRole('button', { name: 'Kontrol et' }));
    expect(await screen.findByText('Yanlış')).toBeOnTheScreen();
    expect(screen.getByText('İlk denemede doğru çiftler: 2/4')).toBeOnTheScreen();

    // Finish the lesson: the exercise comes back once at the end.
    fireEvent.press(screen.getByRole('button', { name: 'Devam' }));
    pair('hello', 'merhaba');
    pair('yes', 'evet');
    pair('no', 'hayır');
    pair('please', 'lütfen');
    fireEvent.press(screen.getByRole('button', { name: 'Kontrol et' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Devam' }));
    await screen.findByText('Ders tamamlandı!');

    const hello = await getMemory(db, 'item.hello');
    const no = await getMemory(db, 'item.no');
    expect(Date.parse(hello!.due)).toBeLessThan(Date.parse(no!.due));
  });
});
