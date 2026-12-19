import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useApp, useProfile } from '../../app/AppContext';
import type { CourseExercise } from '../../core/content/buildCourse';
import type { GradeOutcome } from '../../core/grading/types';
import {
  answerCurrent,
  createSession,
  currentExerciseId,
  isFinished,
  progress,
  removeUpcoming,
  wrongItemIds,
  type Session,
} from '../../core/lesson/session';
import { targetAnswer } from '../../core/lesson/spokenAnswer';
import type { MemoryState } from '../../core/types';
import { soundFor } from '../../core/feedbackSound';
import { useSounds } from '../audio/sounds';
import { addAnswerReport } from '../../data/answerReportRepo';
import type { SessionSummary } from '../../data/completeSession';
import { listMemories } from '../../data/memoryRepo';
import { refreshRemindersFromDb } from '../notifications/reminderService';
import { ReminderQuestionView } from '../settings/ReminderQuestionView';
import { t } from '../../i18n';
import { Button } from '../ui/Button';
import { space, useThemedStyles, type Palette } from '../ui/theme';
import { definitionFor } from './exercises/registry';
import { FeedbackPanel } from './FeedbackPanel';
import { CelebrationView, ResultsView } from './ResultsView';

const LISTENING_PAUSE_MS = 15 * 60 * 1000; // SPEC §8.9
const SPEAKING_PAUSE_MS = 15 * 60 * 1000; // SPEC §6.9

// Exercises answered by tapping choices or tiles; typing gets no tick.
function tapSounds(exercise: CourseExercise): boolean {
  if (exercise.type === 'typeAnswer') return false;
  if (exercise.type === 'fillBlank') return exercise.choices !== undefined;
  return true;
}

// Plays a list of exercises (SPEC §8.4), saves the session through
// `onComplete`, then shows results and milestones (SPEC §8.5). Shared by
// lessons and review sessions.
export function SessionPlayer({
  exercises,
  kind,
  onComplete,
  onExit,
  onNext,
}: {
  exercises: CourseExercise[];
  kind: 'lesson' | 'review' | 'practice';
  onComplete: (session: Session) => Promise<SessionSummary>;
  onExit: () => void;
  // Opens the next lesson; offered on the results screen when given.
  onNext?: () => void;
}) {
  const styles = useThemedStyles(makeStyles);
  const { db, now, course, pauseListening, pauseSpeaking, setProfile } = useApp();
  const play = useSounds();
  const profile = useProfile();
  const byId = useMemo(() => new Map(exercises.map((e) => [e.id, e])), [exercises]);

  const [session, setSession] = useState<Session>(() => createSession(exercises));
  const [answer, setAnswer] = useState<unknown>(null);
  const [outcome, setOutcome] = useState<GradeOutcome | null>(null);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [summary, setSummary] = useState<SessionSummary | null>(null);
  // results → one screen per milestone (number) → reminder question → exit
  const [stage, setStage] = useState<'results' | number | 'reminder'>('results');
  const savingStarted = useRef(false);
  // Where the learner goes once results, milestones and questions are done.
  const goNext = useRef(false);
  const states = useRef(new Map<string, MemoryState>());

  useEffect(() => {
    listMemories(db).then((ms) => {
      states.current = new Map(ms.map((m) => [m.itemId, m.state]));
    });
  }, [db]);

  const finished = isFinished(session);
  // A stable answer handler: exercises such as matchPairs call it from an
  // effect, so a new function every render would loop. Taps on choices and
  // tiles get a tick; typing does not (SPEC §6.5).
  const currentId = currentExerciseId(session);
  const tick = currentId ? tapSounds(byId.get(currentId)!) : false;
  const onAnswer = useCallback(
    (value: unknown) => {
      if (value !== null && tick) play('tap');
      setAnswer(value);
    },
    [tick, play],
  );

  // Android back works like Close (X): it asks first, and closes the question
  // again if it is open (SPEC §8.4). Nothing to lose once the session is over.
  useEffect(() => {
    if (finished) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setConfirmLeave((open) => !open);
      return true;
    });
    return () => sub.remove();
  }, [finished]);
  useEffect(() => {
    if (!finished || savingStarted.current) return;
    savingStarted.current = true;
    onComplete(session).then((result) => {
      setSummary(result);
      setProfile(result.profile);
      refreshRemindersFromDb(db, result.profile, now());
    });
  }, [finished, session, onComplete, setProfile, db, now]);
  // The finish sound once the results are in (SPEC §6.5).
  useEffect(() => {
    if (summary) play('finish');
  }, [summary, play]);

  if (finished) {
    const leave = () => (goNext.current && onNext ? onNext() : onExit());
    const nextStage = (current: 'results' | number) => {
      const next = current === 'results' ? 0 : current + 1;
      if (summary && next < summary.milestones.length) setStage(next);
      // Asked once, after the first completed lesson (SPEC §8.6).
      else if (kind === 'lesson' && !profile.reminderAsked) setStage('reminder');
      else leave();
    };
    const afterResults = (toNext: boolean) => {
      goNext.current = toNext;
      nextStage('results');
    };
    if (!summary) {
      return (
        <View style={styles.centered}>
          <Text style={styles.message}>{t.lesson.saving}</Text>
        </View>
      );
    }
    if (stage === 'reminder') return <ReminderQuestionView onDone={leave} />;
    return stage === 'results' ? (
      <ResultsView
        summary={summary}
        kind={kind}
        showStreak={profile.showStreak}
        mistakes={wrongItemIds(session).flatMap((id) => {
          const item = course.items.get(id);
          return item ? [{ target: item.text, source: item.translations[0] ?? '' }] : [];
        })}
        onContinue={() => afterResults(false)}
        onNext={onNext ? () => afterResults(true) : undefined}
      />
    ) : (
      <CelebrationView milestone={summary.milestones[stage]!} onContinue={() => nextStage(stage)} />
    );
  }

  const exercise = byId.get(currentExerciseId(session)!)!;
  const definition = definitionFor(exercise);
  const { done, total } = progress(session);

  const check = () => {
    const result = definition.grade(exercise, answer, course.languages);
    play(soundFor(result));
    setOutcome(result);
  };
  // "My answer should be accepted" (SPEC §6.5): saved locally, no network.
  const report = () =>
    addAnswerReport(db, {
      exerciseId: exercise.id,
      answer: (answer as { text?: string } | null)?.text ?? '',
      reportedAt: now().toISOString(),
    });
  const cantSpeak = () => {
    pauseSpeaking(now().getTime() + SPEAKING_PAUSE_MS);
    setSession((s) => removeUpcoming(s, (id) => byId.get(id)?.type === 'speak'));
    setAnswer(null);
  };
  // Exercises that check themselves (speak) are graded on the answer.
  const selfCheck = (value: unknown) => {
    setAnswer(value);
    const result = definition.grade(exercise, value, course.languages);
    play(soundFor(result));
    setOutcome(result);
  };
  const cantListen = () => {
    pauseListening(now().getTime() + LISTENING_PAUSE_MS);
    setSession((s) => removeUpcoming(s, (id) => byId.get(id)?.type === 'listenTap'));
    setAnswer(null);
  };
  const next = () => {
    if (!outcome) return;
    setSession((s) => answerCurrent(s, outcome, (id) => states.current.get(id)));
    setOutcome(null);
    setAnswer(null);
  };

  // The keyboard must not cover Check (typed answers). Android draws edge to
  // edge, so the window no longer shrinks for the keyboard on its own.
  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <View style={styles.top}>
        <Pressable accessibilityRole="button" accessibilityLabel={t.lesson.close} onPress={() => setConfirmLeave(true)} hitSlop={12}>
          <Text style={styles.close}>✕</Text>
        </Pressable>
        <View accessibilityRole="progressbar" accessibilityLabel={t.lesson.progress(done, total)} style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${(done / total) * 100}%` }]} />
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        {/* key: a fresh component per exercise attempt */}
        <definition.Component
          key={`${exercise.id}-${done}`}
          exercise={exercise}
          answer={answer}
          onAnswer={onAnswer}
          onSelfCheck={selfCheck}
          locked={outcome !== null}
          outcome={outcome}
          onCantListen={cantListen}
          onCantSpeak={cantSpeak}
        />
      </ScrollView>

      {outcome ? (
        <FeedbackPanel
          outcome={outcome}
          note={exercise.note}
          spoken={targetAnswer(exercise)}
          onContinue={next}
          onReport={exercise.type === 'typeAnswer' ? report : undefined}
        />
      ) : definition.checksItself ? null : (
        <View style={styles.bottom}>
          <Button label={t.lesson.check} onPress={check} disabled={answer === null} />
        </View>
      )}

      {confirmLeave && (
        <View style={styles.overlay}>
          <View style={styles.dialog}>
            <Text accessibilityRole="header" style={styles.dialogTitle}>
              {t.lesson.leaveTitle}
            </Text>
            <Text style={styles.message}>{t.lesson.leaveBody}</Text>
            <Button label={t.lesson.stay} onPress={() => setConfirmLeave(false)} />
            <Button label={t.lesson.leave} onPress={onExit} />
          </View>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.lg, padding: space.lg },
  top: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md },
  close: { fontSize: 24, color: colors.muted },
  progressTrack: { flex: 1, height: 12, borderRadius: 6, backgroundColor: colors.border, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: colors.correct },
  body: { padding: space.lg },
  bottom: { padding: space.md },
  message: { fontSize: 17, color: colors.text, textAlign: 'center' },
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    padding: space.lg,
  },
  dialog: { backgroundColor: colors.background, borderRadius: 16, padding: space.lg, gap: space.md },
  dialogTitle: { fontSize: 20, fontWeight: '700', color: colors.text },
});
