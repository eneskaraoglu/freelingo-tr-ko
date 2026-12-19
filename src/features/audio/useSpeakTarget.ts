import { useCallback } from 'react';

import { useApp } from '../../app/AppContext';
import { speechRate } from '../../core/voice';
import { speakTarget } from './speech';

// Speaks the target language at the speed chosen in Settings (SPEC §8.8).
// Works before onboarding too (normal speed then).
export function useSpeakTarget(): (text: string) => void {
  const setting = useApp().profile?.speechRate ?? 'normal';
  return useCallback((text: string) => void speakTarget(text, speechRate(setting, false)), [setting]);
}
