import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useApp, useProfile } from '../../app/AppContext';
import { knownLessonProgress, knownMemories } from '../../core/content/released';
import { localDateString } from '../../core/dates';
import { computeStats, reviewStats, type DayXp, type ReviewStats, type Stats } from '../../core/stats';
import { activityDate } from '../../core/streak';
import { listDailyActivity } from '../../data/dailyActivityRepo';
import { listLessonProgress } from '../../data/lessonProgressRepo';
import { listMemories } from '../../data/memoryRepo';
import { listReviewLogSince } from '../../data/reviewLogRepo';
import { t } from '../strings';
import { Button } from '../ui/Button';
import { Screen } from '../ui/Screen';
import { space, useTheme, useThemedStyles, type Palette } from '../ui/theme';

// Reloads each time the screen comes into view (SPEC §8.11).
type Loaded = { stats: Stats; review: ReviewStats };

function useStats(): Loaded | null {
  const { db, course, now } = useApp();
  const profile = useProfile();
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      (async () => {
        const current = now();
        const since30 = new Date(current.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();
        const [progress, saved, days, log] = await Promise.all([
          listLessonProgress(db),
          listMemories(db),
          listDailyActivity(db),
          listReviewLogSince(db, since30),
        ]);
        const memories = new Map(knownMemories(course, saved).map((m) => [m.itemId, m]));
        const today = activityDate(localDateString(current), days);
        const stats = computeStats({
          course,
          days,
          memories,
          completedLessonIds: new Set(knownLessonProgress(course, progress).map((p) => p.lessonId)),
          startingPoint: profile.startingPoint,
          today,
        });
        const review = reviewStats({ log, memories, course, today, now: current.toISOString() });
        if (active) setLoaded({ stats, review });
      })();
      return () => {
        active = false;
      };
    }, [db, course, now, profile.startingPoint]),
  );
  return loaded;
}

export function ProgressScreen({ onExit }: { onExit: () => void }) {
  const styles = useThemedStyles(makeStyles);
  const colors = useTheme();
  const profile = useProfile();
  const loaded = useStats();
  const stats = loaded?.stats;
  const review = loaded?.review;

  return (
    <Screen testID="progress-screen">
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        <Text accessibilityRole="header" style={styles.title}>
          {t.progress.title}
        </Text>

        {!stats ? (
          <ActivityIndicator color={colors.primary} />
        ) : !stats.hasActivity ? (
          <Text style={styles.empty}>{t.progress.empty}</Text>
        ) : (
          <>
            <View style={styles.cards}>
              <Card label={t.progress.totalXp} value={String(stats.totalXp)} />
              {profile.showStreak && <Card label={t.progress.currentStreak} value={t.progress.days(stats.currentStreak)} />}
              <Card label={t.progress.longestStreak} value={t.progress.days(stats.longestStreak)} />
              <Card label={t.progress.daysLearned} value={String(stats.daysLearned)} />
            </View>

            <Text accessibilityRole="header" style={styles.heading}>
              {t.progress.last7Days}
            </Text>
            <XpChart days={stats.last7Days} />
            <Text style={styles.note}>{t.progress.last30Days(stats.xp30Days)}</Text>

            <Text accessibilityRole="header" style={styles.heading}>
              {t.progress.words}
            </Text>
            <View style={styles.cards}>
              <Card label={t.progress.learned} value={String(stats.words.learned)} />
              <Card label={t.progress.inProgress} value={String(stats.words.inProgress)} />
              <Card label={t.progress.notStarted} value={String(stats.words.notStarted)} />
            </View>
            <Text style={styles.subheading}>{t.progress.byLevel}</Text>
            {stats.wordsByCefr.map((l) => (
              <ProgressRow
                key={l.level}
                label={t.progress.levelRow(t.path.cefr(l.level), l.learned, l.total)}
                value={l.total === 0 ? 0 : l.learned / l.total}
              />
            ))}

            {review && review.answers30 > 0 && (
              <>
                <Text accessibilityRole="header" style={styles.heading}>
                  {t.progress.review}
                </Text>
                <View style={styles.cards}>
                  <Card label={t.progress.answers7} value={String(review.answers7)} />
                  <Card label={t.progress.accuracy30} value={t.progress.percent(review.accuracy30)} />
                  <Card label={t.progress.atRisk} value={String(review.atRisk)} />
                </View>
                <Text style={styles.note}>{t.progress.atRiskHint}</Text>
                {review.mostLapsed.length > 0 && (
                  <>
                    <Text style={styles.subheading}>{t.progress.mostLapsed}</Text>
                    {review.mostLapsed.map((w) => (
                      <Text key={w.itemId} style={styles.note}>
                        {t.progress.lapsedRow(w.text, w.translation, w.lapses)}
                      </Text>
                    ))}
                  </>
                )}
              </>
            )}

            <Text accessibilityRole="header" style={styles.heading}>
              {t.progress.course}
            </Text>
            <Text style={styles.note}>{t.progress.lessonsDone(stats.course.percent)}</Text>
            {stats.sections.map((s) => (
              <View key={s.id} style={styles.section}>
                <Text style={styles.sectionTitle}>{s.title}</Text>
                <ProgressRow
                  label={t.progress.units(s.completedUnits, s.totalUnits)}
                  value={s.totalUnits === 0 ? 0 : s.completedUnits / s.totalUnits}
                />
              </View>
            ))}
          </>
        )}

        <Button label={t.progress.back} onPress={onExit} variant="secondary" />
      </ScrollView>
    </Screen>
  );
}

function Card({ label, value }: { label: string; value: string }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View accessible accessibilityLabel={t.progress.card(label, value)} style={styles.card}>
      <Text style={styles.cardValue}>{value}</Text>
      <Text style={styles.cardLabel}>{label}</Text>
    </View>
  );
}

function ProgressRow({ label, value }: { label: string; value: number }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${Math.round(value * 100)}%` }]} />
      </View>
    </View>
  );
}

const weekday = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();

// Bars scale to the week's best day. A goal day also gets a ✓ so it is not
// shown by colour alone (SPEC §8.9).
function XpChart({ days }: { days: DayXp[] }) {
  const styles = useThemedStyles(makeStyles);
  const max = Math.max(1, ...days.map((d) => d.xp));
  return (
    <View testID="xp-chart" style={styles.chart}>
      {days.map((d) => (
        <View
          key={d.date}
          testID="xp-bar"
          accessible
          accessibilityLabel={t.progress.bar(t.progress.weekdays[weekday(d.date)]!, d.xp, d.goalMet)}
          style={styles.barColumn}
        >
          <Text style={styles.barValue}>{d.xp}</Text>
          <View style={styles.barArea}>
            <View style={[styles.bar, d.goalMet && styles.barGoal, { height: `${Math.round((d.xp / max) * 100)}%` }]} />
          </View>
          <Text style={styles.barDay}>{t.progress.weekdaysShort[weekday(d.date)]}</Text>
          <Text style={styles.barMark}>{d.goalMet ? '✓' : ' '}</Text>
        </View>
      ))}
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    content: { padding: space.md, gap: space.md },
    title: { fontSize: 26, fontWeight: '700', color: colors.text },
    heading: { fontSize: 20, fontWeight: '700', color: colors.text, marginTop: space.sm },
    subheading: { fontSize: 16, fontWeight: '600', color: colors.text },
    note: { fontSize: 15, color: colors.muted },
    empty: { fontSize: 17, color: colors.muted, paddingVertical: space.lg },
    cards: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
    card: {
      flexGrow: 1,
      flexBasis: '45%',
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      padding: space.md,
    },
    cardValue: { fontSize: 24, fontWeight: '700', color: colors.text },
    cardLabel: { fontSize: 14, color: colors.muted },
    row: { gap: space.xs },
    rowLabel: { fontSize: 15, color: colors.text },
    track: { height: 10, borderRadius: 5, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
    fill: { height: '100%', backgroundColor: colors.primary },
    section: { gap: space.xs },
    sectionTitle: { fontSize: 16, fontWeight: '600', color: colors.text },
    chart: { flexDirection: 'row', gap: space.xs, alignItems: 'flex-end' },
    barColumn: { flex: 1, alignItems: 'center', gap: 2 },
    barValue: { fontSize: 12, color: colors.muted },
    barArea: { height: 120, width: '70%', justifyContent: 'flex-end' },
    bar: { width: '100%', minHeight: 2, borderRadius: 4, backgroundColor: colors.muted },
    barGoal: { backgroundColor: colors.primary },
    barDay: { fontSize: 13, color: colors.text },
    barMark: { fontSize: 13, color: colors.correct },
  });
