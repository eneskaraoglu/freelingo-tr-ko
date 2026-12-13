import { useMemo, useRef, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { version } from '../../../package.json';
import { useApp, useProfile } from '../../app/AppContext';
import { langPair } from '../../config/langPair';
import { sentenceCredits } from '../../core/content/credits';
import type { DailyGoal, Profile } from '../../core/types';
import { saveProfile } from '../../data/profileRepo';
import { resetProgress } from '../../data/resetProgress';
import { refreshRemindersFromDb, requestReminderPermission } from '../notifications/reminderService';
import { t } from '../../i18n';
import { Button } from '../ui/Button';
import { ChoiceCard } from '../ui/ChoiceCard';
import { Screen } from '../ui/Screen';
import { Switch } from '../ui/Switch';
import { space, useThemedStyles, type Palette } from '../ui/theme';
import { TimeStepper } from './TimeStepper';

export const DEFAULT_REMINDER_TIME = '19:00'; // SPEC §7.8
export const PRIVACY_POLICY_URL = langPair.privacyPolicyUrl; // docs/RELEASE.md

// SPEC §8.8. Every change is saved at once; no "Save" button.
export function SettingsScreen() {
  const styles = useThemedStyles(makeStyles);
  const { db, now, setProfile, course } = useApp();
  const credits = useMemo(() => sentenceCredits(course), [course]);
  const profile = useProfile();
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  // Changes are applied to the latest saved profile, so two quick taps
  // never overwrite each other with a stale copy.
  const latest = useRef(profile);
  const save = async (patch: Partial<Profile>, remindersChanged = false) => {
    const next = { ...latest.current, ...patch };
    latest.current = next;
    await saveProfile(db, next);
    setProfile(next);
    if (remindersChanged) await refreshRemindersFromDb(db, next, now());
  };

  const toggleReminders = async (on: boolean) => {
    if (!on) return save({ reminderEnabled: false }, true);
    const granted = await requestReminderPermission();
    setPermissionDenied(!granted);
    if (granted) {
      await save({ reminderEnabled: true, reminderTime: latest.current.reminderTime ?? DEFAULT_REMINDER_TIME }, true);
    }
  };

  const reset = async () => {
    await resetProgress(db);
    setProfile(null);
  };

  return (
    <Screen testID="settings-screen">
      <ScrollView contentContainerStyle={styles.content}>
        <Text accessibilityRole="header" style={styles.title}>
          {t.settings.title}
        </Text>

        <Section title={t.settings.dailyGoal}>
          <View accessibilityRole="radiogroup" style={styles.options}>
            {([1, 2, 3] as DailyGoal[]).map((n) => (
              <ChoiceCard
                key={n}
                role="radio"
                title={t.dailyGoal.option(n)}
                hint={t.dailyGoal.minutes(n)}
                selected={profile.dailyGoal === n}
                onPress={() => save({ dailyGoal: n }, true)}
              />
            ))}
          </View>
        </Section>

        <Section title={t.settings.reminders}>
          <Switch label={t.settings.reminderSwitch} value={profile.reminderEnabled} onChange={toggleReminders} />
          {permissionDenied && <Text style={styles.note}>{t.reminders.permissionDenied}</Text>}
          {profile.reminderEnabled && profile.reminderTime && (
            <TimeStepper value={profile.reminderTime} onChange={(time) => save({ reminderTime: time }, true)} />
          )}
        </Section>

        <Section title={t.settings.showStreak}>
          <Switch label={t.settings.showStreak} value={profile.showStreak} onChange={(v) => save({ showStreak: v })} />
        </Section>

        <Section title={t.settings.audio}>
          <Text style={styles.label}>{t.settings.speechRate}</Text>
          <View accessibilityRole="radiogroup" style={styles.row}>
            {(['normal', 'slow'] as const).map((rate) => (
              <View key={rate} style={styles.flex}>
                <ChoiceCard
                  role="radio"
                  title={rate === 'normal' ? t.settings.normal : t.settings.slow}
                  selected={profile.speechRate === rate}
                  onPress={() => save({ speechRate: rate })}
                />
              </View>
            ))}
          </View>
          <Switch label={t.settings.soundEffects} value={profile.soundEffects} onChange={(v) => save({ soundEffects: v })} />
        </Section>

        <Section title={t.settings.appearance}>
          <View accessibilityRole="radiogroup" style={styles.options}>
            {(['system', 'light', 'dark'] as const).map((theme) => (
              <ChoiceCard
                key={theme}
                role="radio"
                title={t.settings.theme[theme]}
                selected={profile.theme === theme}
                onPress={() => save({ theme })}
              />
            ))}
          </View>
        </Section>

        <Section title={t.settings.about}>
          <Text style={styles.note}>{t.settings.version(version)}</Text>
          <Text style={styles.note}>{t.settings.contentNote}</Text>
          <Text style={styles.note}>{t.settings.licensesNote}</Text>
          <Pressable accessibilityRole="link" accessibilityLabel={t.settings.privacy} onPress={() => Linking.openURL(PRIVACY_POLICY_URL)} hitSlop={8}>
            <Text style={styles.link}>{t.settings.privacy}</Text>
          </Pressable>
        </Section>

        {credits.length > 0 && (
          <Section title={t.settings.credits}>
            {credits.map((c) => (
              <View key={c.dataset} style={styles.credits}>
                <CreditLink label={t.settings.creditsDataset(c.dataset, c.license)} url={c.url} />
                <CreditLink label={t.settings.creditsLicense(c.license)} url={c.licenseUrl} />
                {c.sentences.map((s) => (
                  <Text key={s.ref} style={styles.note}>
                    {t.settings.creditsSentence(s.ref, s.authors)}
                  </Text>
                ))}
              </View>
            ))}
          </Section>
        )}

        {confirmReset ? (
          <View style={styles.confirm}>
            <Text style={styles.label}>{t.settings.resetConfirm}</Text>
            <Button label={t.settings.resetNo} onPress={() => setConfirmReset(false)} />
            <Button label={t.settings.resetYes} onPress={reset} />
          </View>
        ) : (
          <Button label={t.settings.reset} onPress={() => setConfirmReset(true)} />
        )}
      </ScrollView>
    </Screen>
  );
}

// A dataset or licence name that opens its web page (when known).
function CreditLink({ label, url }: { label: string; url?: string }) {
  const styles = useThemedStyles(makeStyles);
  if (!url) return <Text style={styles.note}>{label}</Text>;
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={label} onPress={() => Linking.openURL(url)} hitSlop={8}>
      <Text style={styles.link}>{label}</Text>
    </Pressable>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={styles.sectionTitle}>
        {title}
      </Text>
      {children}
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  content: { padding: space.lg, gap: space.lg },
  title: { fontSize: 26, fontWeight: '700', color: colors.text },
  section: { gap: space.sm },
  sectionTitle: { fontSize: 19, fontWeight: '700', color: colors.text },
  options: { gap: space.sm },
  row: { flexDirection: 'row', gap: space.sm },
  flex: { flex: 1 },
  label: { fontSize: 17, color: colors.text },
  note: { fontSize: 15, color: colors.muted },
  link: { fontSize: 16, color: colors.primary },
  credits: { gap: space.xs },
  confirm: { gap: space.md, padding: space.md, borderWidth: 2, borderColor: colors.wrong, borderRadius: 12 },
});
