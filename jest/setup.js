// Local notifications need the phone; tests use this fake and inspect the
// calls (expo-notifications is imported as a jest mock everywhere).
jest.mock('expo-notifications', () => ({
  SchedulableTriggerInputTypes: { DATE: 'date' },
  AndroidImportance: { DEFAULT: 3 },
  requestPermissionsAsync: jest.fn(async () => ({ granted: true, status: 'granted' })),
  scheduleNotificationAsync: jest.fn(async () => 'id'),
  cancelAllScheduledNotificationsAsync: jest.fn(async () => {}),
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(async () => null),
}));


// jest-expo looks like Expo Go; tests behave like a real build unless a test
// says otherwise (see notifications/__tests__/expoGo.test.ts).
jest.mock('../src/features/notifications/expoGo', () => ({ inExpoGo: () => false }));

// Sound effects (SPEC §8.8): no audio in Jest. The fake records every player
// created and every play() so tests can check what would have sounded.
jest.mock('expo-audio', () => {
  const players = [];
  globalThis.__audioPlayers = players;
  return {
    createAudioPlayer: jest.fn((source) => {
      const player = { source, playing: false, play: jest.fn(), seekTo: jest.fn(async () => {}), remove: jest.fn() };
      players.push(player);
      return player;
    }),
    setAudioModeAsync: jest.fn(async () => {}),
  };
});
