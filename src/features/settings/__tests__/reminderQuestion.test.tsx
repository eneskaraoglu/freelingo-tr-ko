/**
 * @jest-environment node
 */
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import * as Notifications from 'expo-notifications';

import { renderApp } from '../../../app/__tests__/testApp';
import { buildCourse } from '../../../core/content/buildCourse';
import { validCourse } from '../../../core/content/__tests__/fixtures';
import type { DailyActivity, Profile } from '../../../core/types';
import { upsertDailyActivity } from '../../../data/dailyActivityRepo';
import { getProfile } from '../../../data/profileRepo';

const schedule = Notifications.scheduleNotificationAsync as jest.Mock;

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
  reminderAsked: false,
  theme: 'system',
};

function course() {
  const files = validCourse();
  files.units['u01.json']!.lessons[0]!.exercises = [files.units['u01.json']!.lessons[0]!.exercises[0]!];
  return buildCourse(files);
}

async function finishFirstLesson() {
  const app = await renderApp({ profile, course: course() });
  fireEvent.press(await screen.findByRole('button', { name: 'Ders 1, şimdi' }));
  fireEvent.press(await screen.findByRole('radio', { name: 'merhaba' }));
  fireEvent.press(screen.getByRole('button', { name: 'Kontrol et' }));
  fireEvent.press(await screen.findByRole('button', { name: 'Devam' }));
  await screen.findByText('Ders tamamlandı!');
  fireEvent.press(await screen.findByRole('button', { name: 'Derslere dön' }));
  return app;
}

beforeEach(() => schedule.mockClear());

describe('reminder question after the first lesson (SPEC §8.6)', () => {
  it('asks once, and "Evet" turns reminders on at the chosen time', async () => {
    const { db } = await finishFirstLesson();
    expect(await screen.findByText('Her gün hatırlatma ister misin?')).toBeOnTheScreen();
    fireEvent.press(screen.getByRole('button', { name: '30 dakika önce' }));
    expect(screen.getByText('18:30')).toBeOnTheScreen();
    fireEvent.press(screen.getByRole('button', { name: 'Evet' }));

    expect(await screen.findByTestId('path-screen')).toBeOnTheScreen();
    expect(await getProfile(db)).toMatchObject({ reminderAsked: true, reminderEnabled: true, reminderTime: '18:30' });
    // Today's goal is met, so the first reminder is tomorrow.
    await waitFor(() => expect(schedule).toHaveBeenCalledTimes(7));
    expect(schedule.mock.calls[0][0].trigger.date).toEqual(new Date('2026-10-19T15:30:00.000Z'));
  });

  it('"Şimdi değil" keeps reminders off and does not ask again', async () => {
    const { db } = await finishFirstLesson();
    fireEvent.press(await screen.findByRole('button', { name: 'Şimdi değil' }));
    expect(await screen.findByTestId('path-screen')).toBeOnTheScreen();
    expect(await getProfile(db)).toMatchObject({ reminderAsked: true, reminderEnabled: false });
    expect(schedule).not.toHaveBeenCalled();
  });
});

describe('reminder back-off (SPEC §7.8)', () => {
  const learned = (date: string): DailyActivity => ({
    date,
    xp: 10,
    lessonsCompleted: 1,
    reviewsCompleted: 0,
    goalMet: true,
    freezeUsed: false,
  });

  it('after 3 quiet days, asks once whether to change the time or pause; pausing turns them off', async () => {
    const { db } = await renderApp({
      profile: { ...profile, reminderAsked: true, reminderEnabled: true, reminderTime: '19:00', freezesHeld: 0 },
      prepare: (database) => upsertDailyActivity(database, learned('2026-10-14')),
    });
    expect(await screen.findByText('Hatırlatmalar şu an işine yaramıyor olabilir. Saati değiştirmek ya da duraklatmak ister misin?')).toBeOnTheScreen();
    fireEvent.press(screen.getByRole('button', { name: 'Duraklat' }));
    await waitFor(async () => expect((await getProfile(db))!.reminderEnabled).toBe(false));
    expect(screen.queryByText(/işine yaramıyor/)).toBeNull();
  });
});
