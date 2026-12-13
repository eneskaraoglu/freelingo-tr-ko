/**
 * @jest-environment node
 */
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import * as Notifications from 'expo-notifications';
import { Linking, StyleSheet } from 'react-native';

import langPair from '../../../../langpair.json';
import { version } from '../../../../package.json';

import { renderApp } from '../../../app/__tests__/testApp';
import { buildCourse, type Course } from '../../../core/content/buildCourse';
import { validCourse } from '../../../core/content/__tests__/fixtures';
import type { Profile } from '../../../core/types';
import { listLessonProgress, recordLessonCompletion } from '../../../data/lessonProgressRepo';
import { getProfile } from '../../../data/profileRepo';
import { darkColors, lightColors } from '../../ui/theme';
import { t } from '../../../i18n';

const schedule = Notifications.scheduleNotificationAsync as jest.Mock;
const cancelAll = Notifications.cancelAllScheduledNotificationsAsync as jest.Mock;
const requestPermission = Notifications.requestPermissionsAsync as jest.Mock;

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

async function openSettings(p: Profile = profile, course?: Course) {
  const app = await renderApp({ profile: p, course, prepare: (db) => recordLessonCompletion(db, 'en-tr.u01.l01', 1, '2026-10-15T08:00:00.000Z') });
  fireEvent.press(await screen.findByRole('button', { name: 'Ayarlar' }));
  await screen.findByTestId('settings-screen');
  return app;
}

beforeEach(() => {
  schedule.mockClear();
  cancelAll.mockClear();
  requestPermission.mockClear();
});

const background = (id: string) => StyleSheet.flatten(screen.getByTestId(id).props.style).backgroundColor;

describe('Settings (SPEC §8.8)', () => {
  it('offers Sistem / Açık / Koyu with the current choice selected (SPEC §8.10)', async () => {
    await openSettings({ ...profile, theme: 'light' });
    expect(screen.getByText('Görünüm')).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: 'Sistem' })).not.toBeChecked();
    expect(screen.getByRole('radio', { name: 'Açık' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Koyu' })).not.toBeChecked();
  });

  it('stacks the three theme choices so the labels never break mid-word on a narrow phone', async () => {
    await openSettings();
    // Found on an LG V30 (360 dp): three cards in a row wrapped "Sis/tem".
    let group = screen.getByRole('radio', { name: 'Sistem' }).parent;
    while (group && group.props.accessibilityRole !== 'radiogroup') group = group.parent;
    expect(StyleSheet.flatten(group!.props.style).flexDirection).not.toBe('row');
  });

  it('switches to the dark theme at once and saves it', async () => {
    const { db } = await openSettings({ ...profile, theme: 'light' });
    expect(background('settings-screen')).toBe(lightColors.background);
    fireEvent.press(screen.getByRole('radio', { name: 'Koyu' }));
    await waitFor(() => expect(background('settings-screen')).toBe(darkColors.background));
    await waitFor(async () => expect((await getProfile(db))!.theme).toBe('dark'));
  });

  it('changes the daily goal', async () => {
    const { db } = await openSettings();
    fireEvent.press(screen.getByRole('radio', { name: /Günde 3 oturum/ }));
    await waitFor(async () => expect((await getProfile(db))!.dailyGoal).toBe(3));
  });

  it('turns reminders on at 19:00, asks permission and plans 7 local reminders', async () => {
    const { db } = await openSettings();
    fireEvent.press(screen.getByRole('switch', { name: 'Günlük hatırlatma' }));
    await waitFor(() => expect(schedule).toHaveBeenCalledTimes(7));
    expect(requestPermission).toHaveBeenCalled();
    expect((await getProfile(db))!).toMatchObject({ reminderEnabled: true, reminderTime: '19:00' });
    expect(screen.getByText('19:00')).toBeOnTheScreen();
    expect(schedule.mock.calls[0][0]).toMatchObject({
      content: { title: t.reminders.title },
      trigger: { type: 'date', date: new Date('2026-10-18T16:00:00.000Z') },
    });
  });

  it('moves the reminder time in 30-minute steps and re-plans', async () => {
    const { db } = await openSettings({ ...profile, reminderEnabled: true, reminderTime: '19:00' });
    schedule.mockClear();
    fireEvent.press(screen.getByRole('button', { name: '30 dakika sonra' }));
    await waitFor(async () => expect((await getProfile(db))!.reminderTime).toBe('19:30'));
    await waitFor(() => expect(schedule).toHaveBeenCalledTimes(7));
  });

  it('turns reminders off with one tap and cancels them', async () => {
    const { db } = await openSettings({ ...profile, reminderEnabled: true, reminderTime: '19:00' });
    cancelAll.mockClear();
    schedule.mockClear();
    fireEvent.press(screen.getByRole('switch', { name: 'Günlük hatırlatma', checked: true }));
    await waitFor(async () => expect((await getProfile(db))!.reminderEnabled).toBe(false));
    expect(cancelAll).toHaveBeenCalled();
    expect(schedule).not.toHaveBeenCalled();
  });

  it('keeps reminders off when the permission is refused', async () => {
    requestPermission.mockResolvedValueOnce({ granted: false, status: 'denied' });
    const { db } = await openSettings();
    fireEvent.press(screen.getByRole('switch', { name: 'Günlük hatırlatma' }));
    expect(await screen.findByText('Bildirim izni verilmedi. Telefon ayarlarından açabilirsin.')).toBeOnTheScreen();
    expect((await getProfile(db))!.reminderEnabled).toBe(false);
  });

  it('hides the streak, which the path then reflects', async () => {
    const { db } = await openSettings();
    fireEvent.press(screen.getByRole('switch', { name: 'Seriyi göster', checked: true }));
    await waitFor(async () => expect((await getProfile(db))!.showStreak).toBe(false));
  });

  it('sets slow speech and turns sound effects off', async () => {
    const { db } = await openSettings();
    fireEvent.press(screen.getByRole('radio', { name: 'Yavaş' }));
    fireEvent.press(screen.getByRole('switch', { name: 'Ses efektleri', checked: true }));
    await waitFor(async () => expect((await getProfile(db))!).toMatchObject({ speechRate: 'slow', soundEffects: false }));
  });

  it('shows the version and where the content comes from', async () => {
    await openSettings();
    expect(screen.getByText(`Sürüm ${version}`, { exact: false })).toBeOnTheScreen();
    expect(screen.getByText(/İçerik bu proje tarafından yazıldı/)).toBeOnTheScreen();
  });

  it('credits external sentences (CC BY) only when the course uses some', async () => {
    await openSettings();
    expect(screen.queryByText('Örnek cümle kaynakları')).toBeNull();
    screen.unmount();

    const files = validCourse();
    const exercises = files.units['u01.json']!.lessons[0]!.exercises;
    exercises[0] = { ...exercises[0]!, source: { dataset: 'Tatoeba', ref: '1234/5678', license: 'CC BY 2.0 FR', authors: ['alice', 'bob'] } };
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await openSettings(profile, buildCourse(files));
    expect(screen.getByText('Örnek cümle kaynakları')).toBeOnTheScreen();
    expect(screen.getByText('#1234/5678: alice, bob')).toBeOnTheScreen();
    fireEvent.press(screen.getByRole('link', { name: 'Tatoeba (CC BY 2.0 FR)' }));
    expect(open).toHaveBeenCalledWith('https://tatoeba.org');
    fireEvent.press(screen.getByRole('link', { name: 'Lisans: CC BY 2.0 FR' }));
    expect(open).toHaveBeenCalledWith('https://creativecommons.org/licenses/by/2.0/fr/');
    open.mockRestore();
  });

  it('links to the privacy policy (Google Play requires it in the app)', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await openSettings();
    fireEvent.press(screen.getByRole('link', { name: 'Gizlilik politikası' }));
    expect(open).toHaveBeenCalledWith(langPair.privacyPolicyUrl);
    open.mockRestore();
  });

  it('resets all progress after an in-page confirmation and returns to onboarding', async () => {
    const { db } = await openSettings();
    fireEvent.press(screen.getByRole('button', { name: 'İlerlemeyi sıfırla' }));
    expect(await screen.findByText('Tüm ilerleme silinsin mi? Bu geri alınamaz.')).toBeOnTheScreen();
    fireEvent.press(screen.getByRole('button', { name: 'Vazgeç' }));
    expect(await getProfile(db)).not.toBeNull();

    fireEvent.press(screen.getByRole('button', { name: 'İlerlemeyi sıfırla' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Sil' }));
    expect(await screen.findByText(t.welcome.tagline)).toBeOnTheScreen();
    expect(await getProfile(db)).toBeNull();
    expect(await listLessonProgress(db)).toEqual([]);
  });
});
