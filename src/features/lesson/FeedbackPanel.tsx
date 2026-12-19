import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import type { GradeOutcome } from '../../core/grading/types';
import { t } from '../../i18n';
import { AudioButton } from '../audio/AudioButton';
import { Button } from '../ui/Button';
import { useEnterMotion } from '../ui/motion';
import { space, useThemedStyles, type Palette, useTheme } from '../ui/theme';

// Shown after Check (SPEC §6.5). Right/wrong is said in words and an icon,
// never by colour alone (§8.9). `onReport` is given for typed answers only.
// `spoken` is a target-language answer with a play button next to it (§8.4).
export function FeedbackPanel({
  outcome,
  note,
  spoken,
  onContinue,
  onReport,
}: {
  outcome: GradeOutcome;
  note?: string;
  spoken?: string | null;
  onContinue: () => void;
  onReport?: () => Promise<void>;
}) {
  const styles = useThemedStyles(makeStyles);
  const colors = useTheme();
  const [reported, setReported] = useState(false);
  // Slides up and fades in (SPEC §6.5); still when reduce motion is on.
  const enter = useEnterMotion('slide');
  // A self-check (speaking) is never "wrong": it gets a kind word instead.
  const selfCheck = outcome.selfCheck;
  const wrong = outcome.result === 'wrong' && !selfCheck;
  const title = selfCheck
    ? selfCheck === 'good'
      ? t.lesson.speakGood
      : t.lesson.speakRetry
    : outcome.result === 'correct'
      ? t.lesson.correct
      : outcome.result === 'correctWithTypo'
        ? t.lesson.correctWithTypo
        : t.lesson.wrong;
  const accent = selfCheck ? colors.primary : wrong ? colors.wrong : colors.correct;
  const icon = selfCheck ? '🗣' : wrong ? '✗' : '✓';

  // Say the result out loud for screen-reader users. Android also reads the
  // live region; iOS needs this explicit announcement (SPEC §8.9).
  useEffect(() => {
    const answer = outcome.correctAnswer ? ` ${t.lesson.correctAnswer(outcome.correctAnswer)}` : '';
    AccessibilityInfo.announceForAccessibility(`${title}.${answer}`);
  }, [outcome, title]);

  return (
    <Animated.View accessibilityLiveRegion="polite" style={[styles.panel, { borderColor: accent }, enter]}>
      <View style={styles.titleRow}>
        <Text style={[styles.icon, { color: accent }]}>{icon}</Text>
        <Text style={styles.title}>{title}</Text>
      </View>
      {outcome.asciiFallback && outcome.correctAnswer ? (
        <Text style={styles.text}>{t.lesson.turkishSpelling(outcome.fixedAnswer ?? outcome.correctAnswer)}</Text>
      ) : outcome.correctAnswer || spoken ? (
        <View style={styles.answerRow}>
          <Text style={[styles.text, styles.answer]}>
            {outcome.correctAnswer ? t.lesson.correctAnswer(outcome.correctAnswer) : spoken}
          </Text>
          {spoken ? <AudioButton text={spoken} label={t.guidebook.play(spoken)} /> : null}
        </View>
      ) : null}
      {outcome.typoWords?.length ? (
        <Text style={styles.text}>
          {t.lesson.typoFixed('')}
          <Text style={styles.bold}>{outcome.typoWords.join(', ')}</Text>
        </Text>
      ) : null}
      {outcome.message ? <Text style={styles.text}>{t.lesson.pairsRight(outcome.message)}</Text> : null}
      {outcome.questionsRight ? <Text style={styles.text}>{t.lesson.questionsRight(outcome.questionsRight)}</Text> : null}
      {wrong && note ? <Text style={styles.text}>{note}</Text> : null}
      {wrong && onReport ? (
        reported ? (
          <Text style={styles.muted}>{t.lesson.reported}</Text>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.lesson.report}
            onPress={() => onReport().then(() => setReported(true))}
            hitSlop={8}
          >
            <Text style={styles.link}>{t.lesson.report}</Text>
          </Pressable>
        )
      ) : null}
      <Button label={t.lesson.continue} onPress={onContinue} />
    </Animated.View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  panel: { gap: space.sm, padding: space.md, borderTopWidth: 3, backgroundColor: colors.background },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  icon: { fontSize: 24, fontWeight: '700' },
  title: { fontSize: 20, fontWeight: '700', color: colors.text, flexShrink: 1 },
  text: { fontSize: 17, color: colors.text },
  answerRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  answer: { flexShrink: 1 },
  bold: { fontWeight: '700' },
  muted: { fontSize: 15, color: colors.muted },
  link: { fontSize: 16, color: colors.primary },
});
