/**
 * @jest-environment node
 */
import { render, screen } from '@testing-library/react-native';
import { StyleSheet, Text, TextInput } from 'react-native';

import type { Profile } from '../../../core/types';
import { renderApp } from '../../../app/__tests__/testApp';
import { contrastRatio } from '../contrast';
import { uncoloredText } from './a11yAudit';
import { darkColors, lightColors, resolveScheme, ThemeProvider, useTheme, type Palette } from '../theme';
import { t } from '../../../i18n';

// Shows the status-bar style as text so tests can read it.
jest.mock('expo-status-bar', () => {
  const { Text } = jest.requireActual('react-native');
  return { StatusBar: ({ style }: { style: string }) => <Text testID="status-bar">{style}</Text> };
});

const AA = 4.5;
const AA_LARGE = 3;

// SPEC §8.10: every text colour stays readable on the surfaces it is used on.
const pairs: [keyof Palette, keyof Palette, number][] = [
  ['text', 'background', AA],
  ['text', 'surface', AA],
  ['text', 'selected', AA],
  ['muted', 'background', AA],
  ['muted', 'surface', AA],
  ['primary', 'background', AA],
  ['primary', 'selected', AA],
  ['primaryText', 'primary', AA],
  ['correct', 'background', AA],
  ['wrong', 'background', AA],
  ['border', 'background', 1.2],
  ['primary', 'surface', AA_LARGE],
];

describe('contrastRatio', () => {
  it('matches the WCAG reference values', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 1);
    expect(contrastRatio('#FFFFFF', '#FFFFFF')).toBeCloseTo(1, 5);
    expect(contrastRatio('#777777', '#FFFFFF')).toBeCloseTo(4.48, 1);
  });

  it('does not depend on the order of the colours', () => {
    expect(contrastRatio('#1A6FD8', '#FFFFFF')).toBeCloseTo(contrastRatio('#FFFFFF', '#1A6FD8'), 5);
  });
});

describe('palettes', () => {
  it('have the same keys in light and dark', () => {
    expect(Object.keys(darkColors).sort()).toEqual(Object.keys(lightColors).sort());
  });

  it.each([
    ['light', lightColors],
    ['dark', darkColors],
  ])('keep WCAG AA contrast in the %s palette', (_name, palette) => {
    for (const [fg, bg, min] of pairs) {
      const ratio = contrastRatio(palette[fg], palette[bg]);
      if (ratio < min) throw new Error(`${fg} on ${bg}: ${ratio.toFixed(2)} < ${min}`);
    }
  });

  it('differ between light and dark', () => {
    expect(darkColors.background).not.toBe(lightColors.background);
    expect(darkColors.text).not.toBe(lightColors.text);
  });
});

describe('resolveScheme', () => {
  it('uses an explicit choice', () => {
    expect(resolveScheme('dark', 'light')).toBe('dark');
    expect(resolveScheme('light', 'dark')).toBe('light');
  });

  it('follows the system when the choice is "system" or missing', () => {
    expect(resolveScheme('system', 'dark')).toBe('dark');
    expect(resolveScheme(undefined, 'dark')).toBe('dark');
    expect(resolveScheme('system', 'light')).toBe('light');
  });

  it('falls back to light when the system reports nothing', () => {
    expect(resolveScheme('system', null)).toBe('light');
    expect(resolveScheme(undefined, undefined)).toBe('light');
  });
});

function Probe() {
  const c = useTheme();
  return <Text testID="probe">{c.background}</Text>;
}

describe('ThemeProvider', () => {
  it('gives the light palette by default', () => {
    render(<Probe />);
    expect(screen.getByTestId('probe')).toHaveTextContent(lightColors.background);
  });

  it('gives the dark palette for scheme="dark"', () => {
    render(
      <ThemeProvider scheme="dark">
        <Probe />
      </ThemeProvider>,
    );
    expect(screen.getByTestId('probe')).toHaveTextContent(darkColors.background);
  });
});

describe('uncoloredText', () => {
  it('reports outermost text without a colour and accepts coloured or nested text', () => {
    render(
      <>
        <Text>bare</Text>
        <Text style={{ color: '#000000' }}>
          coloured <Text>nested</Text>
        </Text>
      </>,
    );
    expect(uncoloredText()).toEqual(['bare']);
  });

  it('reports inputs without a text or placeholder colour', () => {
    render(
      <>
        <TextInput accessibilityLabel="a" placeholder="yaz" />
        <TextInput accessibilityLabel="b" placeholder="yaz" placeholderTextColor="#777777" style={{ color: '#000000' }} />
      </>,
    );
    expect(uncoloredText()).toEqual(['a (text)', 'a (placeholder)']);
  });
});

const profile: Profile = {
  courseId: 'en-tr',
  createdAt: '2026-10-17T09:00:00.000Z',
  dailyGoal: 1,
  startingPoint: 'new',
  reminderEnabled: false,
  reminderTime: null,
  freezesHeld: 1,
  showStreak: true,
  speechRate: 'normal',
  soundEffects: true,
  reminderAsked: true,
  theme: 'system',
};

const bg = (id: string) => StyleSheet.flatten(screen.getByTestId(id).props.style).backgroundColor;

describe('app in dark mode', () => {
  it('paints onboarding with the dark palette', async () => {
    await renderApp({ scheme: 'dark' });
    await screen.findByText(t.welcome.tagline);
    expect(bg('screen')).toBe(darkColors.background);
  });

  it('paints the path with the dark palette', async () => {
    await renderApp({ profile, scheme: 'dark' });
    await screen.findByTestId('path-screen');
    expect(bg('path-screen')).toBe(darkColors.background);
  });

  it('stays light by default', async () => {
    await renderApp({ profile });
    await screen.findByTestId('path-screen');
    expect(bg('path-screen')).toBe(lightColors.background);
  });
});

describe('saved theme choice (SPEC §8.10)', () => {
  it('opens dark when the profile says dark', async () => {
    await renderApp({ profile: { ...profile, theme: 'dark' } });
    await screen.findByTestId('path-screen');
    expect(bg('path-screen')).toBe(darkColors.background);
  });

  it('opens light when the profile says light', async () => {
    await renderApp({ profile: { ...profile, theme: 'light' } });
    await screen.findByTestId('path-screen');
    expect(bg('path-screen')).toBe(lightColors.background);
  });

  it('draws light status-bar icons on the dark theme and dark icons on the light theme', async () => {
    await renderApp({ profile: { ...profile, theme: 'dark' } });
    await screen.findByTestId('path-screen');
    expect(screen.getByTestId('status-bar')).toHaveTextContent('light');
    screen.unmount();
    await renderApp({ profile: { ...profile, theme: 'light' } });
    await screen.findByTestId('path-screen');
    expect(screen.getByTestId('status-bar')).toHaveTextContent('dark');
  });
});
