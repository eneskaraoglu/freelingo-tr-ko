import type * as NotificationsModule from 'expo-notifications';
import { Platform } from 'react-native';

import { localDateString } from '../../core/dates';
import { planReminders } from '../../core/reminders';
import type { Profile } from '../../core/types';
import { getDailyActivity } from '../../data/dailyActivityRepo';
import type { Db } from '../../data/db';
import { t } from '../../i18n';
import { inExpoGo } from './expoGo';

// The only module that talks to expo-notifications. Reminders are local,
// opt-in and at most one a day (SPEC §7.8).

const CHANNEL_ID = 'reminders';

// Expo Go on Android lacks this package's native code and crashes as soon as
// it is loaded, so it is loaded lazily and reminders are off there.
export const remindersAvailable = (): boolean => !inExpoGo();

function notifications(): typeof NotificationsModule | null {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return remindersAvailable() ? require('expo-notifications') : null;
}

export async function requestReminderPermission(): Promise<boolean> {
  const Notifications = notifications();
  if (!Notifications) return false;
  try {
    const result = await Notifications.requestPermissionsAsync();
    return result.granted;
  } catch {
    return false;
  }
}

// Same as refreshReminders, reading whether today's goal is met from storage.
export async function refreshRemindersFromDb(db: Db, profile: Profile, now: Date): Promise<void> {
  const today = await getDailyActivity(db, localDateString(now));
  await refreshReminders(profile, { goalMetToday: today?.goalMet ?? false, now });
}

// Rebuilds the next week of reminders from the profile. Called when the app
// opens, after each session and whenever reminder settings change.
export async function refreshReminders(profile: Profile, input: { goalMetToday: boolean; now: Date }): Promise<void> {
  const Notifications = notifications();
  if (!Notifications) return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!profile.reminderEnabled || !profile.reminderTime) return;
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
        name: t.settings.reminders,
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }
    const plan = planReminders({
      time: profile.reminderTime,
      now: input.now,
      goalMetToday: input.goalMetToday,
      messageCount: t.reminders.messages.length,
      seed: profile.createdAt,
    });
    for (const reminder of plan) {
      await Notifications.scheduleNotificationAsync({
        content: { title: t.reminders.title, body: t.reminders.messages[reminder.messageIndex]! },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: reminder.at, channelId: CHANNEL_ID },
      });
    }
  } catch {
    // Reminders are a convenience; a failure must never block learning.
  }
}
