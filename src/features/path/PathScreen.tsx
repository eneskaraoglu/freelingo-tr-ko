import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useApp, useProfile } from '../../app/AppContext';
import { currentPosition, defaultOpenSection, learnedWordsInUnit, type LessonStatus, type PathLesson } from '../../core/path';
import { t } from '../strings';
import { saveProfile } from '../../data/profileRepo';
import { refreshRemindersFromDb } from '../notifications/reminderService';
import { Button } from '../ui/Button';
import { Screen } from '../ui/Screen';
import { space, useThemedStyles, type Palette, useTheme } from '../ui/theme';
import { useReducedMotion } from '../ui/useReducedMotion';
import { usePathData } from './usePathData';

// Space kept above the current unit when the path scrolls to it.
const SCROLL_MARGIN = 24;

type Props = {
  onOpenLesson: (lessonId: string) => void;
  onOpenReview: () => void;
  onOpenGuidebook: (unitId: string) => void;
  onOpenSettings: () => void;
  onOpenJump: (sectionId: string) => void;
  onOpenProgress: () => void;
  onOpenSheets: () => void;
};

// Home screen (SPEC §8.3).
export function PathScreen({ onOpenLesson, onOpenReview, onOpenGuidebook, onOpenSettings, onOpenJump, onOpenProgress, onOpenSheets }: Props) {
  const styles = useThemedStyles(makeStyles);
  const colors = useTheme();
  const { db, now, course, freezesUsedOnOpen, setProfile } = useApp();
  const [backoffDismissed, setBackoffDismissed] = useState(false);
  const profile = useProfile();
  const data = usePathData();
  const [lockedNoteFor, setLockedNoteFor] = useState<string | null>(null);
  // Sections the learner opened or closed; until then only the section with
  // the current lesson is open, so ~600 lessons never render at once.
  const [toggled, setToggled] = useState<ReadonlyMap<string, boolean>>(new Map());
  // Units the learner opened or closed; until then finished units are folded
  // to one row, so the current lesson is never far down (SPEC §8.3).
  const [toggledUnits, setToggledUnits] = useState<ReadonlyMap<string, boolean>>(new Map());
  const reducedMotion = useReducedMotion();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const currentUnitRef = useRef<ComponentRef<typeof View>>(null);
  const scrollOffset = useRef(0);

  // Scroll to the unit with the current lesson whenever the data reloads,
  // which happens each time the path comes into view (SPEC §8.3). Both
  // views are measured on screen (`measure` works on every architecture;
  // `measureLayout` refused the scroll content under the new one), and the
  // difference plus the current offset is the unit's place in the content.
  const scrollToCurrent = useCallback(() => {
    const scroll = scrollRef.current;
    const unit = currentUnitRef.current;
    if (!scroll || !unit || typeof unit.measure !== 'function') return;
    const native = scroll.getNativeScrollRef?.() ?? scroll;
    if (typeof native.measure !== 'function') return;
    unit.measure((_x, _y, _w, _h, _pageX, unitTop) => {
      native.measure((_x2, _y2, _w2, _h2, _pageX2, scrollTop) => {
        const y = scrollOffset.current + unitTop - scrollTop - SCROLL_MARGIN;
        scroll.scrollTo({ y: Math.max(0, y), animated: !reducedMotion });
      });
    });
  }, [reducedMotion]);
  useEffect(() => {
    if (!data) return;
    const frame = requestAnimationFrame(scrollToCurrent);
    return () => cancelAnimationFrame(frame);
  }, [data, scrollToCurrent]);

  if (!data) {
    return (
      <Screen testID="path-screen">
        <View style={styles.loading}>
          <ActivityIndicator color={colors.primary} />
        </View>
      </Screen>
    );
  }

  // "Pause" turns reminders off; they can be turned on again in Settings.
  const pauseReminders = async () => {
    setBackoffDismissed(true);
    const next = { ...profile, reminderEnabled: false };
    await saveProfile(db, next);
    setProfile(next);
    await refreshRemindersFromDb(db, next, now());
  };

  const openByDefault = defaultOpenSection(data.path);
  const isOpen = (sectionId: string) => toggled.get(sectionId) ?? sectionId === openByDefault;
  const toggle = (sectionId: string) => setToggled((m) => new Map(m).set(sectionId, !isOpen(sectionId)));
  const isUnitOpen = (unitId: string, status: 'completed' | 'inProgress' | 'locked') =>
    toggledUnits.get(unitId) ?? status !== 'completed';
  const toggleUnit = (unitId: string, open: boolean) => setToggledUnits((m) => new Map(m).set(unitId, !open));
  const position = currentPosition(data.path);

  const press = (l: PathLesson) => {
    if (l.playable) onOpenLesson(l.lesson.id);
    else setLockedNoteFor(l.lesson.id);
  };

  return (
    <Screen testID="path-screen">
    <ScrollView
      ref={scrollRef}
      style={styles.screen}
      contentContainerStyle={styles.content}
      onScroll={(e) => {
        scrollOffset.current = e.nativeEvent.contentOffset.y;
      }}
      scrollEventThrottle={100}
    >
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Pressable accessibilityRole="button" accessibilityLabel={t.progress.open} onPress={onOpenProgress} hitSlop={8}>
            <Text style={styles.link}>📊 {t.progress.open}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={t.sheets.open} onPress={onOpenSheets} hitSlop={8}>
            <Text style={styles.link}>📚 {t.sheets.open}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={t.settings.open} onPress={onOpenSettings} hitSlop={8}>
            <Text style={styles.link}>⚙ {t.settings.open}</Text>
          </Pressable>
        </View>
        {data.offerReminderBackoff && !backoffDismissed && (
          <View style={styles.backoff}>
            <Text style={styles.headerText}>{t.reminders.backoff}</Text>
            <View style={styles.backoffButtons}>
              <Button label={t.reminders.changeTime} onPress={() => { setBackoffDismissed(true); onOpenSettings(); }} />
              <Button label={t.reminders.pause} onPress={pauseReminders} />
            </View>
          </View>
        )}
        {freezesUsedOnOpen > 0 && <Text style={styles.note}>{t.streak.freezeNote(freezesUsedOnOpen)}</Text>}
        <Text style={styles.headerStrong}>
          {profile.showStreak ? t.streak.header(data.streak) : t.results.totalDays(data.totalDays)}
        </Text>
        <Text style={styles.headerText}>{t.path.today(data.sessionsToday, profile.dailyGoal)}</Text>
        <Text style={styles.headerText}>{t.path.reviewDue(data.dueCount)}</Text>
        <Button label={t.path.reviewLabel(data.dueCount)} onPress={onOpenReview} testID="review-button" a11yLabel={t.path.reviewA11y(data.dueCount)} />
        {/* Where the learner left off, one tap away (SPEC §8.3). */}
        {position && (() => {
          const unitTitle = position.unit.unit.title;
          const lessonLabel = t.path.lessonLabel(position.lesson.lesson.kind, position.lesson.lesson.order);
          return (
            <View style={styles.continueCard}>
              <Text style={styles.headerText}>{t.path.continueWhere(unitTitle, lessonLabel)}</Text>
              <Button
                label={t.path.continue}
                a11yLabel={t.path.continueA11y(unitTitle, lessonLabel)}
                onPress={() => onOpenLesson(position.lesson.lesson.id)}
              />
            </View>
          );
        })()}
      </View>

      {data.path.sections.map(({ section, units, completedUnits, totalUnits }) => (
        <View key={section.id} style={styles.section}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.path.sectionToggleA11y(section.title, isOpen(section.id))}
            accessibilityState={{ expanded: isOpen(section.id) }}
            onPress={() => toggle(section.id)}
            style={styles.sectionHeader}
          >
            <View style={styles.flex}>
              <Text accessibilityRole="header" style={styles.sectionTitle}>
                {section.title}
              </Text>
              <Text style={styles.muted}>{t.path.sectionProgress(t.path.cefr(section.cefr), completedUnits, totalUnits)}</Text>
            </View>
            <Text style={styles.link}>{isOpen(section.id) ? `▾ ${t.path.sectionHide}` : `▸ ${t.path.sectionShow}`}</Text>
          </Pressable>

          {/* Not reached yet: offer the jump test (SPEC §4.3). */}
          {units.every((u) => u.lessons.every((l) => l.status === 'locked')) && (
            <Button
              label={t.jump.button}
              a11yLabel={t.jump.buttonA11y(section.title)}
              onPress={() => onOpenJump(section.id)}
              variant="secondary"
            />
          )}

          {isOpen(section.id) && units.map(({ unit, status, lessons }) => {
            const words = learnedWordsInUnit(course, unit.id, data.memories);
            const open = isUnitOpen(unit.id, status);
            const isCurrent = position?.unit.unit.id === unit.id;
            const guidebookLink = (
              // Always available, even for locked units (SPEC §8.7).
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t.guidebook.openA11y(unit.title)}
                onPress={() => onOpenGuidebook(unit.id)}
                hitSlop={8}
              >
                <Text style={styles.link}>{t.guidebook.open}</Text>
              </Pressable>
            );
            if (!open) {
              // A finished unit folds to one row (SPEC §8.3).
              return (
                <View key={unit.id} style={styles.unit}>
                  <View style={styles.unitHeader}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t.path.unitToggleA11y(unit.title, false)}
                      accessibilityState={{ expanded: false }}
                      onPress={() => toggleUnit(unit.id, false)}
                      style={styles.flex}
                    >
                      <Text style={styles.unitTitle}>{unit.title}</Text>
                      <Text style={styles.muted}>{t.path.unitDone(lessons.length)}</Text>
                    </Pressable>
                    {guidebookLink}
                  </View>
                </View>
              );
            }
            return (
              <View key={unit.id} ref={isCurrent ? currentUnitRef : undefined} style={styles.unit}>
                <View style={styles.unitHeader}>
                  {status === 'completed' ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t.path.unitToggleA11y(unit.title, true)}
                      accessibilityState={{ expanded: true }}
                      onPress={() => toggleUnit(unit.id, true)}
                      style={styles.flex}
                    >
                      <Text style={styles.unitTitle}>{unit.title}</Text>
                    </Pressable>
                  ) : (
                    <Text style={[styles.unitTitle, styles.flex]}>{unit.title}</Text>
                  )}
                  {guidebookLink}
                </View>
                <Text style={styles.muted}>{unit.canDo}</Text>
                <Text style={styles.muted}>{t.path.learnedWords(words.learned, words.total)}</Text>
                <View style={styles.lessons}>
                  {lessons.map((l) => (
                    <View key={l.lesson.id}>
                      <LessonNode lesson={l} onPress={() => press(l)} />
                      {lockedNoteFor === l.lesson.id && <Text style={styles.note}>{t.path.lockedNote}</Text>}
                    </View>
                  ))}
                </View>
              </View>
            );
          })}
        </View>
      ))}
    </ScrollView>
    </Screen>
  );
}

const statusStyle = (colors: Palette): Record<LessonStatus, object> => ({
  completed: { borderColor: colors.correct },
  current: { borderColor: colors.primary, backgroundColor: colors.selected },
  open: { borderColor: colors.border },
  locked: { borderColor: colors.border, opacity: 0.5 },
});

function LessonNode({ lesson: l, onPress }: { lesson: PathLesson; onPress: () => void }) {
  const styles = useThemedStyles(makeStyles);
  const statusStyles = useThemedStyles(statusStyle);
  const label = t.path.lessonLabel(l.lesson.kind, l.lesson.order);
  const status = t.path.status[l.status];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${status}`}
      onPress={onPress}
      style={[styles.node, statusStyles[l.status]]}
    >
      <Text style={styles.nodeLabel}>{label}</Text>
      {/* Status is written out, not shown by colour alone (SPEC §8.9). */}
      <Text style={styles.nodeStatus}>{status}</Text>
    </Pressable>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: space.lg, gap: space.lg },
  header: { gap: space.sm, paddingBottom: space.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  headerText: { fontSize: 16, color: colors.text },
  // Three links; at large font sizes they wrap onto a second line instead of clipping.
  headerTop: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: space.md, rowGap: space.xs },
  flex: { flex: 1 },
  backoff: { gap: space.sm, padding: space.md, borderRadius: 12, borderWidth: 1, borderColor: colors.border },
  backoffButtons: { gap: space.sm },
  headerStrong: { fontSize: 20, fontWeight: '700', color: colors.text },
  continueCard: {
    gap: space.sm,
    padding: space.md,
    marginTop: space.sm,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.primary,
    backgroundColor: colors.selected,
  },
  section: { gap: space.sm },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  sectionTitle: { fontSize: 24, fontWeight: '700', color: colors.text },
  muted: { fontSize: 15, color: colors.muted },
  unit: { gap: space.xs, padding: space.md, borderRadius: 12, borderWidth: 1, borderColor: colors.border },
  unitHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  unitTitle: { fontSize: 20, fontWeight: '700', color: colors.text, flexShrink: 1 },
  link: { fontSize: 16, fontWeight: '600', color: colors.primary },
  lessons: { gap: space.sm, marginTop: space.sm },
  node: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: space.md,
    borderRadius: 12,
    borderWidth: 2,
  },
  nodeLabel: { fontSize: 17, fontWeight: '600', color: colors.text },
  nodeStatus: { fontSize: 15, color: colors.muted },
  note: { fontSize: 14, color: colors.muted, paddingTop: space.xs, paddingLeft: space.sm },
});
