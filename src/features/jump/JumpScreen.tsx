import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { useApp, useProfile } from '../../app/AppContext';
import type { CourseExercise } from '../../core/content/buildCourse';
import { knownLessonProgress } from '../../core/content/released';
import { jumpExercises, planJump } from '../../core/jump';
import type { Session } from '../../core/lesson/session';
import { applyJump } from '../../data/applyJump';
import { completeSession } from '../../data/completeSession';
import { listLessonProgress } from '../../data/lessonProgressRepo';
import { isSupported } from '../lesson/exercises/registry';
import { SessionPlayer } from '../lesson/SessionPlayer';
import { t } from '../../i18n';
import { Button } from '../ui/Button';
import { Screen } from '../ui/Screen';
import { space, useThemedStyles, type Palette, useTheme } from '../ui/theme';

type Loaded = { skippedLessonIds: string[]; words: number; exercises: CourseExercise[] };

// Jump ahead (SPEC §4.3): a short test on the words of the lessons the
// learner would skip. Runs as a review session, so it counts for the day.
export function JumpScreen({ sectionId, onExit }: { sectionId: string; onExit: () => void }) {
  const styles = useThemedStyles(makeStyles);
  const colors = useTheme();
  const { db, course, now } = useApp();
  const profile = useProfile();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      const progress = knownLessonProgress(course, await listLessonProgress(db));
      const plan = planJump(course, new Set(progress.map((p) => p.lessonId)), sectionId);
      const exercises = jumpExercises(course, plan.itemIds).filter((e) => isSupported(e.type));
      if (active) setLoaded({ skippedLessonIds: plan.skippedLessonIds, words: plan.itemIds.length, exercises });
    })();
    return () => {
      active = false;
    };
  }, [db, course, sectionId]);

  const onComplete = useCallback(
    async (session: Session) => {
      const summary = await completeSession(db, { kind: 'review', newItemIds: [], session, now: now(), profile });
      const passed = await applyJump(db, loaded?.skippedLessonIds ?? [], summary.accuracy, now().toISOString());
      return { ...summary, note: passed ? t.jump.passed : t.jump.failed };
    },
    // Saved once at the end; the profile at that moment is what counts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [db, now, loaded],
  );

  if (!loaded) {
    return (
      <Screen testID="jump-screen">
        <View style={styles.centered}>
          <ActivityIndicator color={colors.primary} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen testID="jump-screen">
      {started ? (
        <SessionPlayer exercises={loaded.exercises} kind="review" onComplete={onComplete} onExit={onExit} />
      ) : (
        <View style={styles.centered}>
          <Text accessibilityRole="header" style={styles.title}>
            {t.jump.title}
          </Text>
          <Text style={styles.message}>{t.jump.intro(loaded.words, loaded.skippedLessonIds.length)}</Text>
          <Text style={styles.muted}>{t.jump.noLoss}</Text>
          {loaded.exercises.length > 0 && <Button label={t.jump.start} onPress={() => setStarted(true)} />}
          <Button label={t.lesson.back} onPress={onExit} variant="secondary" />
        </View>
      )}
    </Screen>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.lg, padding: space.lg },
  title: { fontSize: 24, fontWeight: '700', color: colors.text },
  message: { fontSize: 18, color: colors.text, textAlign: 'center' },
  muted: { fontSize: 16, color: colors.muted, textAlign: 'center' },
});
