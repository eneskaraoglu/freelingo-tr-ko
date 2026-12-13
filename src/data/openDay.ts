import { localDateString } from '../core/dates';
import { planFreezes } from '../core/streak';
import type { Profile } from '../core/types';
import { listDailyActivity, upsertDailyActivity } from './dailyActivityRepo';
import { withTransaction, type Db } from './db';
import { saveProfile } from './profileRepo';

// Runs when the app opens (SPEC §7.5): covers missed days with held
// freezes. Safe to run more than once a day.
export async function openDay(db: Db, profile: Profile, now: Date): Promise<{ profile: Profile; freezesUsed: number }> {
  return withTransaction(db, async () => {
    const plan = planFreezes(await listDailyActivity(db), localDateString(now), profile.freezesHeld);
    if (plan.freezeDates.length === 0) return { profile, freezesUsed: 0 };

    for (const date of plan.freezeDates) {
      await upsertDailyActivity(db, {
        date,
        xp: 0,
        lessonsCompleted: 0,
        reviewsCompleted: 0,
        goalMet: false,
        freezeUsed: true,
      });
    }
    const updated = { ...profile, freezesHeld: plan.freezesLeft };
    await saveProfile(db, updated);
    return { profile: updated, freezesUsed: plan.freezeDates.length };
  });
}
