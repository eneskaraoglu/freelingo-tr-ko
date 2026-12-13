import { Animated, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { Milestone } from '../../core/streak';
import type { SessionSummary } from '../../data/completeSession';
import { t } from '../../i18n';
import { Button } from '../ui/Button';
import { useEnterMotion } from '../ui/motion';
import { space, useThemedStyles, type Palette } from '../ui/theme';

// Results after a session (SPEC §8.5). Calm wording, no pressure. `onNext`
// is given when there is a next lesson to go straight to.
export type Mistake = { target: string; source: string };

export function ResultsView({
  summary,
  kind = 'lesson',
  showStreak,
  mistakes = [],
  onContinue,
  onNext,
}: {
  summary: SessionSummary;
  kind?: 'lesson' | 'review' | 'practice';
  showStreak: boolean;
  // Words answered wrong in this session (SPEC §8.5), English – Turkish.
  mistakes?: Mistake[];
  onContinue: () => void;
  onNext?: () => void;
}) {
  const styles = useThemedStyles(makeStyles);
  // The XP pops in once (SPEC §6.5); still when reduce motion is on.
  const pop = useEnterMotion('pop');
  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.texts}>
        <Text accessibilityRole="header" style={styles.title}>
          {kind === 'review' ? t.results.reviewDone : kind === 'practice' ? t.results.practiceDone : t.lesson.done}
        </Text>
        <Animated.Text style={[styles.xp, pop]}>{t.results.xp(summary.xp.total)}</Animated.Text>
        <Text style={styles.muted}>{t.results.breakdown(summary.xp.base, summary.xp.bonus, summary.xp.isReplay, kind)}</Text>
        <Text style={styles.line}>{t.results.accuracy(summary.accuracy)}</Text>
        <Text style={styles.line}>{t.results.newWords(summary.newWords)}</Text>
        <Text style={styles.line}>{t.results.goal(summary.sessionsToday, summary.dailyGoal, summary.goalMet)}</Text>
        <Text style={styles.line}>{showStreak ? t.results.streak(summary.streak) : t.results.totalDays(summary.totalDays)}</Text>
        {summary.freezeEarned && <Text style={styles.line}>{t.results.freezeEarned}</Text>}
        {summary.note !== undefined && <Text style={styles.line}>{summary.note}</Text>}
        {mistakes.length > 0 && (
          <View style={styles.mistakes}>
            <Text accessibilityRole="header" style={styles.mistakesTitle}>
              {t.results.mistakesTitle}
            </Text>
            {mistakes.map((m) => (
              <Text key={m.target} style={styles.line}>
                {t.results.mistake(m.target, m.source)}
              </Text>
            ))}
          </View>
        )}
      </ScrollView>
      {onNext ? (
        <View style={styles.buttons}>
          <Button label={t.lesson.nextLesson} onPress={onNext} />
          <Button label={t.lesson.toPath} onPress={onContinue} variant="secondary" />
        </View>
      ) : (
        <Button label={t.lesson.continue} onPress={onContinue} />
      )}
    </View>
  );
}

// One celebration screen per milestone (SPEC §7.6). No rewards beyond this.
export function CelebrationView({ milestone, onContinue }: { milestone: Milestone; onContinue: () => void }) {
  const styles = useThemedStyles(makeStyles);
  const text = milestone.kind === 'streak' ? t.celebrate.streak(milestone.value) : t.celebrate.words(milestone.value);
  return (
    <View style={styles.container}>
      <View style={styles.texts}>
        <Text style={styles.big}>{milestone.kind === 'streak' ? '🔥' : '📚'}</Text>
        <Text accessibilityRole="header" style={styles.title}>
          {text}
        </Text>
      </View>
      <Button label={t.lesson.continue} onPress={onContinue} />
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  container: { flex: 1, justifyContent: 'space-between', padding: space.lg, gap: space.md },
  buttons: { gap: space.sm },
  texts: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', gap: space.md },
  mistakes: {
    alignSelf: 'stretch',
    gap: space.xs,
    marginTop: space.sm,
    padding: space.md,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  mistakesTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  title: { fontSize: 26, fontWeight: '700', color: colors.text, textAlign: 'center' },
  xp: { fontSize: 36, fontWeight: '800', color: colors.primary },
  line: { fontSize: 18, color: colors.text },
  muted: { fontSize: 15, color: colors.muted },
  big: { fontSize: 64 },
});
