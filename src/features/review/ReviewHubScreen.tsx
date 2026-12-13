import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { useApp } from '../../app/AppContext';
import { knownMemories } from '../../core/content/released';
import { endOfLocalDay } from '../../core/dates';
import { practiceScopes, weakCount, type PracticeScope } from '../../core/review/practiceQueue';
import { listMemories } from '../../data/memoryRepo';
import { listRecentMistakes } from '../../data/reviewLogRepo';
import { t } from '../strings';
import { Button } from '../ui/Button';
import { ChoiceCard } from '../ui/ChoiceCard';
import { Screen } from '../ui/Screen';
import { space, useThemedStyles, type Palette } from '../ui/theme';
import { MISTAKE_DAYS, type PracticeParams } from './PracticeScreen';
import { UnitPicker } from './UnitPicker';

type Loaded = { due: number; weak: number; mistakes: number; learned: number; scopes: PracticeScope[] };

// "Tekrar": the due review plus practice when nothing is due (SPEC §5.5).
// Reloads whenever it comes into view, so a second session can start
// right after the first.
export function ReviewHubScreen({
  onStart,
  onOpenSheets,
  onExit,
}: {
  onStart: (params: PracticeParams) => void;
  onOpenSheets: () => void;
  onExit: () => void;
}) {
  const styles = useThemedStyles(makeStyles);
  const { db, course, now } = useApp();
  const [data, setData] = useState<Loaded | null>(null);
  const [picking, setPicking] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      (async () => {
        const today = now();
        const since = new Date(today.getTime() - MISTAKE_DAYS * 24 * 60 * 60 * 1000).toISOString();
        const [saved, mistakes] = await Promise.all([listMemories(db), listRecentMistakes(db, since)]);
        const memories = knownMemories(course, saved);
        const endOfDay = Date.parse(endOfLocalDay(today));
        const learnedIds = new Set(memories.filter((m) => m.state !== 'new').map((m) => m.itemId));
        const result: Loaded = {
          due: memories.filter((m) => m.state !== 'new' && Date.parse(m.due) <= endOfDay).length,
          weak: weakCount(memories, { endOfDay: endOfLocalDay(today) }),
          mistakes: mistakes.filter((m) => learnedIds.has(m.itemId)).length,
          learned: learnedIds.size,
          scopes: practiceScopes(course, memories),
        };
        if (active) setData(result);
      })();
      return () => {
        active = false;
      };
    }, [db, course, now]),
  );

  return (
    <Screen testID="review-hub">
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        <Text accessibilityRole="header" style={styles.title}>
          {t.review.title}
        </Text>
        {data && (
          <>
            <View style={styles.dueCard}>
              <Text style={styles.dueText}>{t.path.reviewDue(data.due)}</Text>
              {data.due > 0 && <Button label={t.review.start} a11yLabel={t.review.startA11y(data.due)} onPress={() => onStart({ mode: 'due' })} />}
            </View>
            {data.learned === 0 ? (
              <Text style={styles.text}>{t.review.noWords}</Text>
            ) : (
              <>
                <Text accessibilityRole="header" style={styles.heading}>
                  {t.review.practiceHeading}
                </Text>
                <ChoiceCard
                  title={t.review.weak}
                  hint={t.review.weakHint(data.weak)}
                  disabled={data.weak === 0}
                  onPress={() => onStart({ mode: 'weak' })}
                />
                <ChoiceCard
                  title={t.review.mistakes}
                  hint={t.review.mistakesHint(data.mistakes)}
                  disabled={data.mistakes === 0}
                  onPress={() => onStart({ mode: 'mistakes' })}
                />
                <ChoiceCard title={t.review.pickUnit} hint={t.review.pickUnitHint} selected={picking} onPress={() => setPicking((p) => !p)} />
                {picking && <UnitPicker scopes={data.scopes} onPick={onStart} />}
              </>
            )}
          </>
        )}
        {/* Sheets are useful before anything is learned, so this card always shows (SPEC §8.12). */}
        <ChoiceCard title={t.sheets.open} hint={t.sheets.hint} onPress={onOpenSheets} />
        <Button label={t.lesson.back} onPress={onExit} variant="secondary" />
      </ScrollView>
    </Screen>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: space.lg, gap: space.md },
  title: { fontSize: 28, fontWeight: '700', color: colors.text },
  heading: { fontSize: 20, fontWeight: '700', color: colors.text, marginTop: space.sm },
  text: { fontSize: 17, color: colors.text },
  dueCard: {
    gap: space.sm,
    padding: space.md,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.primary,
    backgroundColor: colors.selected,
  },
  dueText: { fontSize: 18, fontWeight: '600', color: colors.text },
});
