/**
 * @jest-environment node
 */
import * as Notifications from 'expo-notifications';

import type { Profile } from '../../../core/types';
import { refreshReminders, remindersAvailable, requestReminderPermission } from '../reminderService';

// Expo Go on Android lacks expo-notifications' native code and crashes when
// the package is loaded, so reminders are switched off there (SPEC §7.8).
jest.mock('../expoGo', () => ({ inExpoGo: () => true }));

const profile = {
  createdAt: '2026-10-01T09:00:00.000Z',
  reminderEnabled: true,
  reminderTime: '19:00',
} as Profile;

describe('reminders inside Expo Go', () => {
  it('are reported as unavailable', () => {
    expect(remindersAvailable()).toBe(false);
  });

  it('never ask for permission and never schedule', async () => {
    expect(await requestReminderPermission()).toBe(false);
    await refreshReminders(profile, { goalMetToday: false, now: new Date('2026-10-15T08:00:00.000Z') });
    expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
    expect(Notifications.cancelAllScheduledNotificationsAsync).not.toHaveBeenCalled();
    expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });
});
