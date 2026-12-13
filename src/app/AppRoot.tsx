import { DarkTheme, DefaultTheme, NavigationContainer, type Theme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { initialWindowMetrics, SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import type { Course } from '../core/content/buildCourse';
import { createInitialProfile } from '../core/profile';
import type { Profile, StartingPoint } from '../core/types';
import type { Db } from '../data/db';
import { openDay } from '../data/openDay';
import { refreshRemindersFromDb } from '../features/notifications/reminderService';
import { SettingsScreen } from '../features/settings/SettingsScreen';
import { getProfile, saveProfile } from '../data/profileRepo';
import { GuidebookScreen } from '../features/guidebook/GuidebookScreen';
import { LessonScreen } from '../features/lesson/LessonScreen';
import { DailyGoalScreen } from '../features/onboarding/DailyGoalScreen';
import { JumpScreen } from '../features/jump/JumpScreen';
import { PracticeScreen, type PracticeParams } from '../features/review/PracticeScreen';
import { ReviewHubScreen } from '../features/review/ReviewHubScreen';
import { SheetPracticeScreen } from '../features/sheets/SheetPracticeScreen';
import { SheetScreen } from '../features/sheets/SheetScreen';
import { SheetsScreen } from '../features/sheets/SheetsScreen';
import { StartingPointScreen } from '../features/onboarding/StartingPointScreen';
import { PathScreen } from '../features/path/PathScreen';
import { ProgressScreen } from '../features/progress/ProgressScreen';
import { t } from '../features/strings';
import { Screen } from '../features/ui/Screen';
import { darkColors, ThemeProvider, useThemedStyles, useTheme, type Palette, type ThemeChoice } from '../features/ui/theme';
import { WelcomeScreen } from '../features/welcome/WelcomeScreen';
import { AppContext, type AppState } from './AppContext';

export type RootStackParamList = {
  Welcome: undefined;
  StartingPoint: undefined;
  DailyGoal: { startingPoint: StartingPoint };
  Path: undefined;
  Lesson: { lessonId: string };
  Review: undefined;
  Practice: PracticeParams;
  Sheets: undefined;
  Sheet: { sheetId: string };
  SheetPractice: { sheetId: string };
  Jump: { sectionId: string };
  Guidebook: { unitId: string };
  Settings: undefined;
  Progress: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

type Props = {
  loadDb: () => Promise<Db>;
  loadCourse: () => Course;
  now?: () => Date;
  // Tests pass fixed insets; the app uses the real window metrics.
  safeAreaMetrics?: Metrics | null;
  // Tests can force a theme; otherwise the saved choice applies (SPEC §8.10).
  colorScheme?: ThemeChoice;
};

type Loaded = { db: Db; course: Course; profile: Profile | null; freezesUsedOnOpen: number };

export function AppRoot(props: Props) {
  return (
    <SafeAreaProvider initialMetrics={props.safeAreaMetrics ?? initialWindowMetrics}>
      <AppContent {...props} />
    </SafeAreaProvider>
  );
}

// Module-level so its identity is stable across renders.
const systemNow = () => new Date();

function AppContent({ loadDb, loadCourse, now = systemNow, colorScheme }: Props) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [failed, setFailed] = useState(false);
  const [listeningPausedUntil, pauseListening] = useState(0);
  const [speakingPausedUntil, pauseSpeaking] = useState(0);

  useEffect(() => {
    let active = true;
    (async () => {
      const db = await loadDb();
      const course = loadCourse();
      const stored = await getProfile(db);
      const opened = stored ? await openDay(db, stored, now()) : null;
      if (opened) await refreshRemindersFromDb(db, opened.profile, now());
      if (active) setLoaded({ db, course, profile: opened?.profile ?? null, freezesUsedOnOpen: opened?.freezesUsed ?? 0 });
    })().catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, [loadDb, loadCourse, now]);

  const state = useMemo<AppState | null>(
    () =>
      loaded && {
        ...loaded,
        now,
        setProfile: (profile) => setLoaded((prev) => (prev ? { ...prev, profile } : prev)),
        listeningPausedUntil,
        pauseListening,
        speakingPausedUntil,
        pauseSpeaking,
      },
    [loaded, now, listeningPausedUntil, speakingPausedUntil],
  );

  // Before the profile loads (and during onboarding) the phone's setting applies.
  const themeChoice = colorScheme ?? state?.profile?.theme;
  if (failed || !state) {
    return (
      <Themed choice={themeChoice}>
        <Centered text={failed ? t.common.loadError : t.common.loading} busy={!failed} />
      </Themed>
    );
  }

  const finishOnboarding = async (startingPoint: StartingPoint, dailyGoal: 1 | 2 | 3) => {
    const profile = createInitialProfile({
      courseId: state.course.id,
      now: state.now().toISOString(),
      dailyGoal,
      startingPoint,
    });
    await saveProfile(state.db, profile);
    state.setProfile(profile);
  };

  return (
    <Themed choice={themeChoice}>
      <AppContext.Provider value={state}>
        <ThemedNavigation>
          <Stack.Navigator screenOptions={{ headerShown: false }}>
            {state.profile === null ? (
              <>
                <Stack.Screen name="Welcome">
                  {({ navigation }) => <WelcomeScreen onStart={() => navigation.navigate('StartingPoint')} />}
                </Stack.Screen>
                <Stack.Screen name="StartingPoint">
                  {({ navigation }) => (
                    <StartingPointScreen
                      canStartLater={state.course.sections.length > 1}
                      onChoose={(startingPoint) => navigation.navigate('DailyGoal', { startingPoint })}
                    />
                  )}
                </Stack.Screen>
                <Stack.Screen name="DailyGoal">
                  {({ route }) => (
                    <DailyGoalScreen onDone={(goal) => finishOnboarding(route.params.startingPoint, goal)} />
                  )}
                </Stack.Screen>
              </>
            ) : (
              <>
                <Stack.Screen name="Path">
                  {({ navigation }) => (
                    <PathScreen
                      onOpenLesson={(lessonId) => navigation.navigate('Lesson', { lessonId })}
                      onOpenReview={() => navigation.navigate('Review')}
                      onOpenGuidebook={(unitId) => navigation.navigate('Guidebook', { unitId })}
                      onOpenSettings={() => navigation.navigate('Settings')}
                      onOpenProgress={() => navigation.navigate('Progress')}
                      onOpenSheets={() => navigation.navigate('Sheets')}
                      onOpenJump={(sectionId) => navigation.navigate('Jump', { sectionId })}
                    />
                  )}
                </Stack.Screen>
                <Stack.Screen name="Settings" component={SettingsScreen} />
                <Stack.Screen name="Progress">
                  {({ navigation }) => <ProgressScreen onExit={() => navigation.goBack()} />}
                </Stack.Screen>
                <Stack.Screen name="Guidebook">
                  {({ route }) => <GuidebookScreen unitId={route.params.unitId} />}
                </Stack.Screen>
                {/* No iOS swipe-back mid-session: leaving goes through the "leave?" question. */}
                <Stack.Screen name="Lesson" options={{ gestureEnabled: false }}>
                  {({ route, navigation }) => (
                    <LessonScreen
                      lessonId={route.params.lessonId}
                      onExit={() => navigation.goBack()}
                      onOpenLesson={(lessonId) => navigation.replace('Lesson', { lessonId })}
                    />
                  )}
                </Stack.Screen>
                <Stack.Screen name="Jump" options={{ gestureEnabled: false }}>
                  {({ route, navigation }) => <JumpScreen sectionId={route.params.sectionId} onExit={() => navigation.goBack()} />}
                </Stack.Screen>
                <Stack.Screen name="Review">
                  {({ navigation }) => (
                    <ReviewHubScreen
                      onExit={() => navigation.goBack()}
                      onStart={(params) => navigation.navigate('Practice', params)}
                      onOpenSheets={() => navigation.navigate('Sheets')}
                    />
                  )}
                </Stack.Screen>
                <Stack.Screen name="Sheets">
                  {({ navigation }) => <SheetsScreen onOpen={(sheetId) => navigation.navigate('Sheet', { sheetId })} onExit={() => navigation.goBack()} />}
                </Stack.Screen>
                <Stack.Screen name="Sheet">
                  {({ route, navigation }) => (
                    <SheetScreen
                      sheetId={route.params.sheetId}
                      onOpenGuidebook={(unitId) => navigation.navigate('Guidebook', { unitId })}
                      onPractice={(sheetId) => navigation.navigate('SheetPractice', { sheetId })}
                      onExit={() => navigation.goBack()}
                    />
                  )}
                </Stack.Screen>
                <Stack.Screen name="SheetPractice" options={{ gestureEnabled: false }}>
                  {({ route, navigation }) => <SheetPracticeScreen sheetId={route.params.sheetId} onExit={() => navigation.goBack()} />}
                </Stack.Screen>
                <Stack.Screen name="Practice" options={{ gestureEnabled: false }}>
                  {({ route, navigation }) => <PracticeScreen params={route.params} onExit={() => navigation.goBack()} />}
                </Stack.Screen>
              </>
            )}
          </Stack.Navigator>
        </ThemedNavigation>
      </AppContext.Provider>
    </Themed>
  );
}

// The palette plus a status bar whose icons stay readable on it.
function Themed({ choice, children }: { choice?: ThemeChoice; children: ReactNode }) {
  return (
    <ThemeProvider scheme={choice}>
      <ThemedStatusBar />
      {children}
    </ThemeProvider>
  );
}

function ThemedStatusBar() {
  const colors = useTheme();
  return <StatusBar style={colors === darkColors ? 'light' : 'dark'} />;
}

function ThemedNavigation({ children }: { children: ReactNode }) {
  const colors = useTheme();
  const navTheme = useMemo(() => navigationTheme(colors), [colors]);
  return <NavigationContainer theme={navTheme}>{children}</NavigationContainer>;
}

// Screen transitions and the area behind screens use the app palette, so a
// dark theme never flashes white.
function navigationTheme(colors: Palette): Theme {
  const base = colors === darkColors ? DarkTheme : DefaultTheme;
  return {
    ...base,
    colors: { ...base.colors, primary: colors.primary, background: colors.background, card: colors.surface, text: colors.text, border: colors.border },
  };
}

function Centered({ text, busy = false }: { text: string; busy?: boolean }) {
  const styles = useThemedStyles(makeStyles);
  const colors = useTheme();
  return (
    <Screen>
      <View style={styles.centered}>
        {busy && <ActivityIndicator color={colors.primary} />}
        <Text style={styles.centeredText}>{text}</Text>
      </View>
    </Screen>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, backgroundColor: colors.background },
  centeredText: { fontSize: 16, color: colors.text },
});
