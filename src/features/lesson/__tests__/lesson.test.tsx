/**
 * @jest-environment node
 */
import { act, fireEvent, screen } from '@testing-library/react-native';
import { BackHandler } from 'react-native';

import { renderApp } from '../../../app/__tests__/testApp';
import { buildCourse } from '../../../core/content/buildCourse';
import { validCourse } from '../../../core/content/__tests__/fixtures';
import type { Profile } from '../../../core/types';
import { getLessonProgress } from '../../../data/lessonProgressRepo';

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

// Lesson 1 with two selectMeaning exercises.
function course() {
  const files = validCourse();
  const lesson = files.units['u01.json']!.lessons[0]!;
  lesson.exercises = [
    {
      id: 'en-tr.u01.l01.e01',
      type: 'selectMeaning',
      itemIds: ['item.hello'],
      targetItemIds: ['item.hello'],
      direction: 'toSource',
      prompt: 'hello',
      choices: ['merhaba', 'evet', 'lütfen'],
      answerIndex: 0,
    },
    {
      id: 'en-tr.u01.l01.e02',
      type: 'selectMeaning',
      itemIds: ['item.yes'],
      targetItemIds: ['item.yes'],
      direction: 'toTarget',
      prompt: 'evet',
      choices: ['no', 'yes', 'please'],
      answerIndex: 1,
      note: 'evet = yes',
    },
  ];
  return buildCourse(files);
}

async function openLesson1() {
  const app = await renderApp({ profile, course: course() });
  fireEvent.press(await screen.findByRole('button', { name: 'Ders 1, şimdi' }));
  await screen.findByTestId('lesson-screen');
  return app;
}

const check = () => fireEvent.press(screen.getByRole('button', { name: 'Kontrol et' }));
const next = () => fireEvent.press(screen.getByRole('button', { name: 'Devam' }));

describe('lesson player with selectMeaning (SPEC §8.4, §6.5)', () => {
  it('shows the prompt and the choices, with Check disabled until one is chosen', async () => {
    await openLesson1();
    expect(screen.getByText('hello')).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: 'merhaba' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Kontrol et' })).toBeDisabled();

    fireEvent.press(screen.getByRole('radio', { name: 'evet' }));
    expect(screen.getByRole('radio', { name: 'evet', checked: true })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Kontrol et' })).toBeEnabled();
  });

  it('says when the answer is right', async () => {
    await openLesson1();
    fireEvent.press(screen.getByRole('radio', { name: 'merhaba' }));
    check();
    expect(await screen.findByText('Doğru!')).toBeOnTheScreen();
  });

  it('says when the answer is wrong and shows the correct answer and the note', async () => {
    await openLesson1();
    fireEvent.press(screen.getByRole('radio', { name: 'merhaba' }));
    check();
    next();
    fireEvent.press(await screen.findByRole('radio', { name: 'no' }));
    check();
    expect(await screen.findByText('Yanlış')).toBeOnTheScreen();
    expect(screen.getByText('Doğru cevap: yes')).toBeOnTheScreen();
    expect(screen.getByText('evet = yes')).toBeOnTheScreen();
  });

  it('repeats a wrong exercise at the end, then finishes and unlocks the next lesson', async () => {
    const { db } = await openLesson1();
    fireEvent.press(screen.getByRole('radio', { name: 'lütfen' })); // e1 wrong
    check();
    next();
    fireEvent.press(await screen.findByRole('radio', { name: 'yes' })); // e2 right
    check();
    next();
    expect(await screen.findByText('hello')).toBeOnTheScreen(); // e1 again
    fireEvent.press(screen.getByRole('radio', { name: 'merhaba' }));
    check();
    next();

    expect(await screen.findByText('Ders tamamlandı!')).toBeOnTheScreen();
    expect(await getLessonProgress(db, 'en-tr.u01.l01')).toMatchObject({ timesCompleted: 1, bestAccuracy: 0.5 });

    fireEvent.press(await screen.findByRole('button', { name: 'Derslere dön' }));
    expect(await screen.findByRole('button', { name: 'Ders 1, tamamlandı' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Ders 2, şimdi' })).toBeOnTheScreen();
  });

  it('asks before leaving, and saves nothing when the learner leaves', async () => {
    const { db } = await openLesson1();
    fireEvent.press(screen.getByRole('button', { name: 'Kapat' }));
    expect(await screen.findByText('Dersten çıkılsın mı?')).toBeOnTheScreen();

    fireEvent.press(screen.getByRole('button', { name: 'Kal' }));
    expect(screen.queryByText('Dersten çıkılsın mı?')).toBeNull();

    fireEvent.press(screen.getByRole('button', { name: 'Kapat' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Çık' }));
    expect(await screen.findByRole('button', { name: 'Ders 1, şimdi' })).toBeOnTheScreen();
    expect(await getLessonProgress(db, 'en-tr.u01.l01')).toBeNull();
  });

  it('Android back asks before leaving too, and closes the question again', async () => {
    // The newest handler runs first, as on a phone.
    type Handler = Parameters<typeof BackHandler.addEventListener>[1];
    const handlers: Handler[] = [];
    jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_, handler) => {
      handlers.unshift(handler);
      return { remove: () => handlers.splice(handlers.indexOf(handler), 1) };
    });
    const pressBack = () => act(() => void handlers.find((h) => h({} as Parameters<Handler>[0])));

    const { db } = await openLesson1();
    pressBack();
    expect(await screen.findByText('Dersten çıkılsın mı?')).toBeOnTheScreen();
    pressBack();
    expect(screen.queryByText('Dersten çıkılsın mı?')).toBeNull();
    expect(screen.getByTestId('lesson-screen')).toBeOnTheScreen();
    expect(await getLessonProgress(db, 'en-tr.u01.l01')).toBeNull();
    jest.restoreAllMocks();
  });

  it('shows progress through the lesson', async () => {
    await openLesson1();
    expect(screen.getByLabelText('İlerleme: 0/2')).toBeOnTheScreen();
    fireEvent.press(screen.getByRole('radio', { name: 'merhaba' }));
    check();
    next();
    expect(await screen.findByLabelText('İlerleme: 1/2')).toBeOnTheScreen();
  });
});
