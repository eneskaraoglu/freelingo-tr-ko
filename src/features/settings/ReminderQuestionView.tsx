import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useApp, useProfile } from '../../app/AppContext';
import { saveProfile } from '../../data/profileRepo';
import { refreshRemindersFromDb, requestReminderPermission } from '../notifications/reminderService';
import { t } from '../strings';
import { Button } from '../ui/Button';
import { space, useThemedStyles, type Palette } from '../ui/theme';
import { DEFAULT_REMINDER_TIME } from './SettingsScreen';
import { TimeStepper } from './TimeStepper';

// Asked once, after the first completed lesson (SPEC §8.6). The system
// permission prompt appears only after "Evet".
export function ReminderQuestionView({ onDone }: { onDone: () => void }) {
  const styles = useThemedStyles(makeStyles);
  const { db, now, setProfile } = useApp();
  const profile = useProfile();
  const [time, setTime] = useState(DEFAULT_REMINDER_TIME);

  const answer = async (yes: boolean) => {
    const granted = yes ? await requestReminderPermission() : false;
    const next = { ...profile, reminderAsked: true, reminderEnabled: granted, reminderTime: granted ? time : profile.reminderTime };
    await saveProfile(db, next);
    setProfile(next);
    if (granted) await refreshRemindersFromDb(db, next, now());
    onDone();
  };

  return (
    <View style={styles.container}>
      <View style={styles.texts}>
        <Text accessibilityRole="header" style={styles.title}>
          {t.reminders.question}
        </Text>
        <Text style={styles.hint}>{t.reminders.questionHint}</Text>
        <TimeStepper value={time} onChange={setTime} />
      </View>
      <View style={styles.buttons}>
        <Button label={t.reminders.yes} onPress={() => answer(true)} />
        <Button label={t.reminders.notNow} onPress={() => answer(false)} />
      </View>
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  container: { flex: 1, justifyContent: 'space-between', padding: space.lg },
  texts: { flex: 1, justifyContent: 'center', gap: space.lg },
  title: { fontSize: 24, fontWeight: '700', color: colors.text, textAlign: 'center' },
  hint: { fontSize: 16, color: colors.muted, textAlign: 'center' },
  buttons: { gap: space.md },
});
