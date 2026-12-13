import { fireEvent, render, screen } from '@testing-library/react-native';

import { SafeAreaProvider } from 'react-native-safe-area-context';

import { WelcomeScreen } from '../WelcomeScreen';
import { t } from '../../../i18n';

const metrics = { insets: { top: 0, bottom: 0, left: 0, right: 0 }, frame: { x: 0, y: 0, width: 400, height: 800 } };
const renderWelcome = (onStart: () => void) =>
  render(
    <SafeAreaProvider initialMetrics={metrics}>
      <WelcomeScreen onStart={onStart} />
    </SafeAreaProvider>,
  );

describe('WelcomeScreen', () => {
  it('shows the app name and what it teaches, in Turkish', () => {
    renderWelcome(() => {});

    expect(screen.getByText(t.appName)).toBeOnTheScreen();
    expect(screen.getByText(t.welcome.tagline)).toBeOnTheScreen();
  });

  it('labels the screen title for screen readers', () => {
    renderWelcome(() => {});

    expect(screen.getByRole('header', { name: t.appName })).toBeOnTheScreen();
  });

  it('calls onStart when "Başla" is pressed', () => {
    const onStart = jest.fn();
    renderWelcome(onStart);

    fireEvent.press(screen.getByRole('button', { name: 'Başla' }));
    expect(onStart).toHaveBeenCalledTimes(1);
  });
});
