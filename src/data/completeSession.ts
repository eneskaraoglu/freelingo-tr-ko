import { localDateString } from '../core/dates';
import { accuracy, firstTryCorrect, type Session } from '../core/lesson/session';
import { applyRating, initMemory } from '../core/srs/scheduler';
import { activityDate, currentStreak, earnsFreeze, milestonesReached, totalDaysLearned, type Milestone } from '../core/streak';
import type { DailyActivity, Profile } from '../core/types';
import { sessionXp, type XpBreakdown } from '../core/xp';
import { listDailyActivity, upsertDailyActivity } from './dailyActivityRepo';
import { withTransaction, type Db } from './db';
import { getLessonProgress, recordLessonCompletion } from './lessonProgressRepo';
import { getMemory, listMemories, upsertMemory } from './memoryRepo';
import { saveProfile } from './profileRepo';
import { appendReviewLog } from './reviewLogRepo';

export type SessionSummary = {
  xp: XpBreakdown;
  accuracy: number;
  newWords: number;
  sessionsToday: number;
  dailyGoal: number;
  goalMet: boolean;
  goalJustMet: boolean;
  streakBefore: number;
  streak: number;
  totalDays: number;
  freezeEarned: boolean;
  freezesHeld: number;
  milestones: Milestone[];
  profile: Profile;
  // Extra line for the results screen (e.g. the jump test outcome).
  note?: string;
};

const learnedWords = async (db: Db) => (await listMemories(db)).filter((m) => m.state === 'review').length;

// Saves a finished lesson or review session in one transaction:
// memories and review log (SPEC §3.3, §5.3), lesson progress, today's
// activity, XP, goal and streak freezes (SPEC §7). Returns what the results
// screen shows.
export async function completeSession(
  db: Db,
  input: {
    kind: 'lesson' | 'review' | 'practice'; // practice counts as a review session (SPEC §5.5)
    lessonId?: string;
    newItemIds: string[];
    session: Session;
    now: Date;
    profile: Profile;
  },
): Promise<SessionSummary> {
  const { session, profile } = input;
  const nowIso = input.now.toISOString();

  return withTransaction(db, async () => {
    const days = await listDailyActivity(db);
    const date = activityDate(localDateString(input.now), days);
    const streakBefore = currentStreak(days, date);
    const wordsBefore = await learnedWords(db);
    const isReplay = input.kind === 'lesson' && input.lessonId !== undefined && (await getLessonProgress(db, input.lessonId)) !== null;

    // Memories and review log.
    let newWords = 0;
    for (const itemId of input.newItemIds) if (!(await getMemory(db, itemId))) newWords++;
    for (const [itemId, r] of session.ratings) {
      const memory = (await getMemory(db, itemId)) ?? initMemory(itemId, nowIso);
      await upsertMemory(db, applyRating(memory, r.rating, nowIso));
      await appendReviewLog(db, {
        itemId,
        exerciseId: r.exerciseId,
        reviewedAt: nowIso,
        rating: r.rating,
        correct: r.correct,
        usedHint: r.usedHint,
        hadTypo: r.hadTypo,
        durationMs: 0, // per-answer timing is not measured yet
      });
    }
    for (const itemId of input.newItemIds) {
      if (!(await getMemory(db, itemId))) await upsertMemory(db, initMemory(itemId, nowIso));
    }
    if (input.kind === 'lesson' && input.lessonId) {
      await recordLessonCompletion(db, input.lessonId, accuracy(session), nowIso);
    }

    // Today's activity, goal and streak.
    const xp = sessionXp({ firstTryCorrect: firstTryCorrect(session), isReplay });
    const previous = days.find((d) => d.date === date);
    const lessonsCompleted = (previous?.lessonsCompleted ?? 0) + (input.kind === 'lesson' ? 1 : 0);
    const reviewsCompleted = (previous?.reviewsCompleted ?? 0) + (input.kind !== 'lesson' ? 1 : 0);
    const sessionsToday = lessonsCompleted + reviewsCompleted;
    const goalMet = sessionsToday >= profile.dailyGoal;
    const today: DailyActivity = {
      date,
      xp: (previous?.xp ?? 0) + xp.total,
      lessonsCompleted,
      reviewsCompleted,
      goalMet,
      freezeUsed: previous?.freezeUsed ?? false,
    };
    await upsertDailyActivity(db, today);
    const daysAfter = [...days.filter((d) => d.date !== date), today];
    const streak = currentStreak(daysAfter, date);

    const freezeEarned = earnsFreeze({ streakBefore, streakAfter: streak, freezesHeld: profile.freezesHeld });
    const updatedProfile = freezeEarned ? { ...profile, freezesHeld: profile.freezesHeld + 1 } : profile;
    if (freezeEarned) await saveProfile(db, updatedProfile);

    const wordsAfter = await learnedWords(db);
    return {
      xp,
      accuracy: accuracy(session),
      newWords,
      sessionsToday,
      dailyGoal: profile.dailyGoal,
      goalMet,
      goalJustMet: goalMet && !(previous?.goalMet ?? false),
      streakBefore,
      streak,
      totalDays: totalDaysLearned(daysAfter),
      freezeEarned,
      freezesHeld: updatedProfile.freezesHeld,
      milestones: milestonesReached({ streakBefore, streakAfter: streak, wordsBefore, wordsAfter }),
      profile: updatedProfile,
    };
  });
}
