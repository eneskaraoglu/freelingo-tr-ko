-- Learner data as Freelingo tr -> ko 1.0.0 (versionCode 1, schema v4) stores it.
-- releaseUpgrade.test.ts loads this into a v4 database, upgrades it to the
-- current schema and checks nothing is lost. Never edit a released file;
-- add one per release (docs/RELEASE.md §5).
INSERT INTO profile (id, courseId, createdAt, dailyGoal, reminderEnabled, reminderTime, freezesHeld,
  showStreak, speechRate, soundEffects, startingPoint, reminderAsked, theme)
VALUES (1, 'tr-ko', '2026-10-18T09:00:00.000Z', 2, 1, '19:30', 1, 1, 'slow', 0, 'new', 1, 'system');

INSERT INTO item_memory (itemId, state, difficulty, stability, due, lastReview, reps, lapses) VALUES
  ('item.hello', 'review', 4.9, 3.2, '2026-10-21T09:00:00.000Z', '2026-10-18T09:10:00.000Z', 2, 0),
  ('item.cat', 'learning', 6.1, 0.4, '2026-10-18T09:40:00.000Z', '2026-10-18T09:30:00.000Z', 1, 1);

INSERT INTO review_log (itemId, exerciseId, reviewedAt, rating, correct, usedHint, hadTypo, durationMs) VALUES
  ('item.hello', 'tr-ko.u01.l01.e01', '2026-10-18T09:10:00.000Z', 3, 1, 0, 0, 0),
  ('item.cat', 'tr-ko.u03.l05.g02', '2026-10-18T09:30:00.000Z', 1, 0, 0, 0, 0);

INSERT INTO lesson_progress (lessonId, firstCompletedAt, timesCompleted, bestAccuracy) VALUES
  ('tr-ko.u01.l01', '2026-10-18T09:12:00.000Z', 2, 0.9),
  ('tr-ko.u01.l02', '2026-10-18T09:25:00.000Z', 1, 0.75);

INSERT INTO daily_activity (date, xp, lessonsCompleted, reviewsCompleted, goalMet, freezeUsed) VALUES
  ('2026-10-17', 12, 1, 0, 0, 0),
  ('2026-10-18', 27, 2, 1, 1, 0);

INSERT INTO answer_report (exerciseId, answer, reportedAt) VALUES
  ('tr-ko.u01.l01.e09', '안녕하세요!', '2026-10-18T09:11:00.000Z');
