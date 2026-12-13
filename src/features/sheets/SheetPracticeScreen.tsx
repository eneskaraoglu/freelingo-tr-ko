import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { useApp, useProfile } from '../../app/AppContext';
import type { CourseExercise } from '../../core/content/buildCourse';
import { localDateString } from '../../core/dates';
import type { Session } from '../../core/lesson/session';
import { buildSheetDrill } from '../../core/sheets/sheetDrills';
import { activityDate } from '../../core/streak';
import { completeSession } from '../../data/completeSession';
import { listDailyActivity } from '../../data/dailyActivityRepo';
import { isSupported } from '../lesson/exercises/registry';
import { SessionPlayer } from '../lesson/SessionPlayer';
import { t } from '../../i18n';
import { Button } from '../ui/Button';
import { Screen } from '../ui/Screen';
import { space, useThemedStyles, type Palette, useTheme } from '../ui/theme';

// "Pratik yap" on a reference sheet (SPEC §8.12): a session of generated
// exercises. Rows rotate with the number of sessions done today, so the
// next session covers other rows; the drill never rates word memory.
export function SheetPracticeScreen({ sheetId, onExit }: { sheetId: string; onExit: () => void }) {
  const styles = useThemedStyles(makeStyles);
  const colors = useTheme();
  const { db, course, now } = useApp();
  const profile = useProfile();
  const [exercises, setExercises] = useState<CourseExercise[] | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const sheet = course.sheets.find((s) => s.id === sheetId);
      if (!sheet) {
        if (active) setExercises([]);
        return;
      }
      const today = now();
      const days = await listDailyActivity(db);
      const date = activityDate(localDateString(today), days);
      const activity = days.find((d) => d.date === date);
      const sessionsToday = activity ? activity.lessonsCompleted + activity.reviewsCompleted : 0;
      const built = buildSheetDrill(sheet, { rotation: sessionsToday, seed: `${sheet.id}.${date}.${sessionsToday}`, languages: course.languages }).filter((e) =>
        isSupported(e.type),
      );
      if (active) setExercises(built);
    })();
    return () => {
      active = false;
    };
  }, [db, course, now, sheetId]);

  const onComplete = useCallback(
    (session: Session) => completeSession(db, { kind: 'practice', newItemIds: [], session, now: now(), profile }),
    // Saved once at the end; the profile at that moment is what counts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [db, now],
  );

  return (
    <Screen testID="sheet-practice-screen">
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
        <SessionPlayer exercises={exercises} kind="practice" onComplete={onComplete} onExit={onExit} />
      )}
    </Screen>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.lg, padding: space.lg },
  message: { fontSize: 18, color: colors.text, textAlign: 'center' },
});
