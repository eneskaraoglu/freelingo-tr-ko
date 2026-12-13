import { isRunningInExpoGo } from 'expo';

// True inside the Expo Go development app (not in real builds).
export const inExpoGo = (): boolean => isRunningInExpoGo();
