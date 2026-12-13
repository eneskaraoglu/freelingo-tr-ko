import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';

import { useApp, useProfile } from '../../app/AppContext';
import { endOfLocalDay, localDateString } from '../../core/dates';
import { computePath, type LearningPath } from '../../core/path';
import { shouldOfferReminderBackoff } from '../../core/reminders';
import { activityDate, currentStreak, totalDaysLearned } from '../../core/streak';
import type { ItemMemory } from '../../core/types';
import { listDailyActivity } from '../../data/dailyActivityRepo';
import { listLessonProgress } from '../../data/lessonProgressRepo';
import { listMemories } from '../../data/memoryRepo';
import { knownMemories } from '../../core/content/released';

export type PathData = {
  path: LearningPath;
  memories: Map<string, ItemMemory>;
  dueCount: number;
  sessionsToday: number;
  streak: number;
  totalDays: number;
  offerReminderBackoff: boolean;
};

// Reloads every time the path comes into view, so it reflects a lesson
// that was just finished.
export function usePathData(): PathData | null {
  const { db, course, now } = useApp();
  const profile = useProfile();
  const [data, setData] = useState<PathData | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      (async () => {
        const today = now();
        const [progress, saved, days] = await Promise.all([
          listLessonProgress(db),
          listMemories(db),
          listDailyActivity(db),
        ]);
        const memories = knownMemories(course, saved);
        const date = activityDate(localDateString(today), days);
        const activity = days.find((d) => d.date === date);
        const endOfDay = Date.parse(endOfLocalDay(today));
        const result: PathData = {
          path: computePath(course, {
            completedLessonIds: new Set(progress.map((p) => p.lessonId)),
            startingPoint: profile.startingPoint,
          }),
          memories: new Map(memories.map((m) => [m.itemId, m])),
          dueCount: memories.filter((m) => m.state !== 'new' && Date.parse(m.due) <= endOfDay).length,
          sessionsToday: activity ? activity.lessonsCompleted + activity.reviewsCompleted : 0,
          streak: currentStreak(days, date),
          totalDays: totalDaysLearned(days),
          offerReminderBackoff: shouldOfferReminderBackoff({ reminderEnabled: profile.reminderEnabled, days, today: date }),
        };
        if (active) setData(result);
      })();
      return () => {
        active = false;
      };
    }, [db, course, now, profile.startingPoint, profile.reminderEnabled]),
  );

  return data;
}
