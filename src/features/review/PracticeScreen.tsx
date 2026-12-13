import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { useApp, useProfile } from '../../app/AppContext';
import type { Course, CourseExercise } from '../../core/content/buildCourse';
import { knownMemories } from '../../core/content/released';
import { endOfLocalDay } from '../../core/dates';
import type { Session } from '../../core/lesson/session';
import { buildPracticeQueue, practiceScopes, type PracticeMode } from '../../core/review/practiceQueue';
import { buildReviewExercises } from '../../core/review/reviewExercises';
import { buildReviewQueue } from '../../core/srs/reviewQueue';
import type { ItemMemory } from '../../core/types';
import { completeSession } from '../../data/completeSession';
import { listMemories } from '../../data/memoryRepo';
import { listRecentMistakes } from '../../data/reviewLogRepo';
import { isSupported } from '../lesson/exercises/registry';
import { SessionPlayer } from '../lesson/SessionPlayer';
import { t } from '../strings';
import { Button } from '../ui/Button';
import { Screen } from '../ui/Screen';
import { space, useThemedStyles, type Palette, useTheme } from '../ui/theme';

export type PracticeParams = { mode: 'due' | 'weak' | 'mistakes' | 'unit' | 'section'; scopeId?: string };

export const MISTAKE_DAYS = 14;

// One review or practice session (SPEC §5.5). `due` is the spaced
// repetition review; every other mode practises learned words and updates
// memory the same way.
export function PracticeScreen({ params, onExit }: { params: PracticeParams; onExit: () => void }) {
  const styles = useThemedStyles(makeStyles);
  const colors = useTheme();
  const { db, course, now, listeningPausedUntil } = useApp();
  const profile = useProfile();
  const [exercises, setExercises] = useState<CourseExercise[] | null>(null);
  const kind = params.mode === 'due' ? 'review' : 'practice';

  useEffect(() => {
    let active = true;
    (async () => {
      const today = now();
      const clock = { now: today.toISOString(), endOfDay: endOfLocalDay(today) };
      const memories = knownMemories(course, await listMemories(db));
      const since = new Date(today.getTime() - MISTAKE_DAYS * 24 * 60 * 60 * 1000).toISOString();
      const mistakeIds = params.mode === 'mistakes' ? (await listRecentMistakes(db, since)).map((m) => m.itemId) : [];
      const queue = queueFor(params, { course, memories, clock, mistakeIds });
      const learned = new Set(memories.filter((m) => m.state !== 'new').map((m) => m.itemId));
      const listening = today.getTime() >= listeningPausedUntil;
      // Grouped pairs and generated listening only here, never in lessons or the jump test (SPEC §5.5).
      const built = buildReviewExercises(course, queue, learned, { groupPairs: true, listening }).filter(
        (e) => isSupported(e.type) && (listening || e.type !== 'listenTap'),
      );
      if (active) setExercises(built);
    })();
    return () => {
      active = false;
    };
    // Built once per session; the mode and scope come from the route.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db, course, now, params.mode, params.scopeId]);

  const onComplete = useCallback(
    (session: Session) => completeSession(db, { kind, newItemIds: [], session, now: now(), profile }),
    // Saved once at the end; the profile at that moment is what counts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [db, now, kind],
  );

  return (
    <Screen testID="practice-screen">
      {!exercises ? (
        <View style={styles.centered}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : exercises.length === 0 ? (
        <View style={styles.centered}>
          <Text style={styles.message}>{t.review.nothingToBuild}</Text>
          <Button label={t.lesson.back} onPress={onExit} />
        </View>
      ) : (
        <SessionPlayer exercises={exercises} kind={kind} onComplete={onComplete} onExit={onExit} />
      )}
    </Screen>
  );
}

// Which words a session covers (pure; SPEC §5.5).
export function queueFor(
  params: PracticeParams,
  input: { course: Course; memories: ItemMemory[]; clock: { now: string; endOfDay: string }; mistakeIds: string[] },
): ItemMemory[] {
  const { course, memories, clock, mistakeIds } = input;
  const practice = (mode: PracticeMode) => buildPracticeQueue(memories, mode, clock);
  switch (params.mode) {
    case 'due':
      return buildReviewQueue(memories, clock);
    case 'weak':
      return practice({ kind: 'weak' });
    case 'mistakes':
      return practice({ kind: 'mistakes', recentMistakeIds: mistakeIds });
    case 'section': {
      const scope = practiceScopes(course, memories).find((s) => s.section.id === params.scopeId);
      return practice({ kind: 'items', itemIds: scope?.itemIds ?? [] });
    }
    case 'unit': {
      const scope = practiceScopes(course, memories)
        .flatMap((s) => s.units)
        .find((u) => u.unit.id === params.scopeId);
      return practice({ kind: 'items', itemIds: scope?.itemIds ?? [] });
    }
  }
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.lg, padding: space.lg },
  message: { fontSize: 18, color: colors.text, textAlign: 'center' },
});
