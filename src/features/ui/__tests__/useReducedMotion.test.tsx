import { act, renderHook, waitFor } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';

import { useReducedMotion } from '../useReducedMotion';

// The system "reduce motion" setting turns animations into plain state
// changes (SPEC §8.9).
describe('useReducedMotion', () => {
  afterEach(() => jest.restoreAllMocks());

  it('is false until the setting is read, then follows it', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    const { result } = renderHook(() => useReducedMotion());
    expect(result.current).toBe(false);
    await waitFor(() => expect(result.current).toBe(true));
  });

  it('follows later changes and stops listening on unmount', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
    const remove = jest.fn();
    let handler: ((enabled: boolean) => void) | undefined;
    jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation((event, fn) => {
      if (event === 'reduceMotionChanged') handler = fn as (enabled: boolean) => void;
      return { remove };
    });
    const { result, unmount } = renderHook(() => useReducedMotion());
    await waitFor(() => expect(handler).toBeDefined());
    act(() => handler!(true));
    expect(result.current).toBe(true);
    unmount();
    expect(remove).toHaveBeenCalled();
  });
});
