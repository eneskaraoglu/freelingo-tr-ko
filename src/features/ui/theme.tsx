// Shared colours and spacing (SPEC §8.10). Right/wrong is never shown by
// colour alone (SPEC §8.9). Screens read the active palette through
// useTheme() / useThemedStyles() and never hard-code a colour.
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import type { ThemeChoice } from '../../core/types';

export type { ThemeChoice };

export type Palette = {
  background: string;
  // Cards, sheets and other areas raised from the background.
  surface: string;
  text: string;
  muted: string;
  primary: string;
  primaryText: string;
  border: string;
  selected: string;
  correct: string;
  wrong: string;
  // Dims the screen behind a dialog.
  overlay: string;
};

export const lightColors: Palette = {
  background: '#FFFFFF',
  surface: '#F6F8FA',
  text: '#1F2328',
  muted: '#59636E',
  primary: '#1868CC',
  primaryText: '#FFFFFF',
  border: '#D0D7DE',
  selected: '#E8F1FC',
  correct: '#1A7F37',
  wrong: '#CF222E',
  overlay: 'rgba(0,0,0,0.4)',
};

export const darkColors: Palette = {
  background: '#0F1419',
  surface: '#1A2027',
  text: '#E6EDF3',
  muted: '#9AA4AF',
  primary: '#6CB0FF',
  primaryText: '#0F1419',
  border: '#3A434D',
  selected: '#1C2E44',
  correct: '#4CC36A',
  wrong: '#FF7B72',
  overlay: 'rgba(0,0,0,0.6)',
};

export type ColorScheme = 'light' | 'dark';

// The scheme to draw with: an explicit choice wins, otherwise the system's.
export function resolveScheme(choice: ThemeChoice | undefined, system: string | null | undefined): ColorScheme {
  if (choice === 'light' || choice === 'dark') return choice;
  return system === 'dark' ? 'dark' : 'light';
}

const ThemeContext = createContext<Palette>(lightColors);

export function ThemeProvider({ scheme, children }: { scheme?: ThemeChoice; children: ReactNode }) {
  const system = useColorScheme();
  const palette = resolveScheme(scheme, system) === 'dark' ? darkColors : lightColors;
  return <ThemeContext.Provider value={palette}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Palette {
  return useContext(ThemeContext);
}

// Builds a component's styles once per palette. `make` must be module-level
// so its identity is stable.
export function useThemedStyles<T>(make: (colors: Palette) => T): T {
  const colors = useTheme();
  return useMemo(() => make(colors), [make, colors]);
}

export const space = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };
