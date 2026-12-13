import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { useApp, useProfile } from '../../app/AppContext';
import type { CourseExercise } from '../../core/content/buildCourse';
import { endOfLocalDay } from '../../core/dates';
import { computePath } from '../../core/path';
import type { Session } from '../../core/lesson/session';
import { mixReviews, reviewSlotsFor } from '../../core/review/mixReviews';
import { buildReviewExercises } from '../../core/review/reviewExercises';
import { buildReviewQueue } from '../../core/srs/reviewQueue';
import { completeSession } from '../../data/completeSession';
import { listLessonProgress } from '../../data/lessonProgressRepo';
import { listMemories } from '../../data/memoryRepo';
import { knownMemories } from '../../core/content/released';
import { t } from '../../i18n';
import { Button } from '../ui/Button';
import { Screen } from '../ui/Screen';
import { space, useThemedStyles, type Palette, useTheme } from '../ui/theme';
import { isSupported } from './exercises/registry';
import { SessionPlayer } from './SessionPlayer';

// Plays one lesson of the path. `onOpenLesson` lets the results screen go
// straight to the next lesson (SPEC §8.5).
export function LessonScreen({
  lessonId,
  onExit,
  onOpenLesson,
}: {
  lessonId: string;
  onExit: () => void;
  onOpenLesson?: (lessonId: string) => void;
}) {
  const styles = useThemedStyles(makeStyles);
  const colors = useTheme();
  const { db, course, now, listeningPausedUntil, speakingPausedUntil } = useApp();
  const profile = useProfile();
  const lesson = course.lessons.find((l) => l.id === lessonId);

  // Listening is left out while the learner has paused it (SPEC §8.9).
  const [listeningPausedAtStart] = useState(() => now().getTime() < listeningPausedUntil);
  const [speakingPausedAtStart] = useState(() => now().getTime() < speakingPausedUntil);
  const exercises = useMemo(
    () =>
      (lesson?.exerciseIds ?? [])
        .map((id) => course.exercises.get(id))
        .filter((e) => e !== undefined && isSupported(e.type))
        .filter((e) => !(listeningPausedAtStart && e!.type === 'listenTap'))
        .filter((e) => !(speakingPausedAtStart && e!.type === 'speak'))
        .map((e) => e!),
    [course, lesson, listeningPausedAtStart, speakingPausedAtStart],
  );

  // Learn lessons also review a few due words from earlier lessons (§5.4).
  const [mixed, setMixed] = useState<CourseExercise[] | null>(null);
  useEffect(() => {
    let active = true;
    (async () => {
      if (!lesson || lesson.kind !== 'learn' || reviewSlotsFor(lesson.newItemIds.length) === 0) {
        if (active) setMixed(exercises);
        return;
      }
      const today = now();
      const saved = await listMemories(db);
      const memories = knownMemories(course, saved);
      const ownItems = new Set(exercises.flatMap((e) => e.itemIds));
      const queue = buildReviewQueue(
        memories.filter((m) => !ownItems.has(m.itemId)),
        { now: today.toISOString(), endOfDay: endOfLocalDay(today) },
      ).slice(0, reviewSlotsFor(lesson.newItemIds.length));
      const learned = new Set(memories.filter((m) => m.state !== 'new').map((m) => m.itemId));
      const reviews = buildReviewExercises(course, queue, learned).filter(
        (e) => isSupported(e.type) && !lesson.exerciseIds.includes(e.id) && !(listeningPausedAtStart && e.type === 'listenTap'),
      );
      if (active) setMixed(mixReviews(exercises, reviews));
    })();
    return () => {
      active = false;
    };
  }, [db, course, lesson, exercises, now, listeningPausedAtStart]);

  // The lesson the path offers next, once this one is saved.
  const [nextLessonId, setNextLessonId] = useState<string | null>(null);
  const onComplete = useCallback(
    async (session: Session) => {
      const summary = await completeSession(db, {
        kind: 'lesson',
        lessonId,
        newItemIds: lesson?.newItemIds ?? [],
        session,
        now: now(),
        profile,
      });
      const completed = new Set((await listLessonProgress(db)).map((p) => p.lessonId));
      setNextLessonId(computePath(course, { completedLessonIds: completed, startingPoint: profile.startingPoint }).currentLessonId);
      return summary;
    },
    // Saved once at the end; the profile at that moment is what counts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [db, lessonId, lesson, now, course],
  );

  return (
    <Screen testID="lesson-screen">
      {!lesson || exercises.length === 0 ? (
        <View style={styles.centered}>
          <Text style={styles.message}>{t.lesson.nothingToPlay}</Text>
          <Button label={t.lesson.back} onPress={onExit} />
        </View>
      ) : !mixed ? (
        <View style={styles.centered}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : (
        <SessionPlayer
          exercises={mixed}
          kind="lesson"
          onComplete={onComplete}
          onExit={onExit}
          onNext={nextLessonId && onOpenLesson ? () => onOpenLesson(nextLessonId) : undefined}
        />
      )}
    </Screen>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.lg, padding: space.lg, backgroundColor: colors.background },
  message: { fontSize: 17, color: colors.text, textAlign: 'center' },
});
