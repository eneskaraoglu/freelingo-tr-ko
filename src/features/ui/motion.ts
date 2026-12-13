import { useEffect, useState } from 'react';
import { Animated } from 'react-native';

import type { ChoiceStatus } from '../../core/choiceStatus';
import { useReducedMotion } from './useReducedMotion';

// Small motions for answers and feedback (SPEC §6.5), all on the native
// driver and all skipped when the system asks for reduced motion (§8.9).
// Animated values live in lazy state: created once, never read from a ref
// during render.
const useAnimatedValue = (initial: number) => useState(() => new Animated.Value(initial))[0];

// Press feedback: a slight shrink while the finger is down.
export function usePressScale() {
  const reduced = useReducedMotion();
  const scale = useAnimatedValue(1);
  const to = (value: number) => {
    if (reduced) return;
    Animated.spring(scale, { toValue: value, speed: 40, bounciness: 4, useNativeDriver: true }).start();
  };
  return { scale, onPressIn: () => to(0.97), onPressOut: () => to(1) };
}

// Result feedback: a short pulse for a correct choice, a shake for a wrong one.
export function useStatusMotion(status: ChoiceStatus) {
  const reduced = useReducedMotion();
  const scale = useAnimatedValue(1);
  const translateX = useAnimatedValue(0);
  useEffect(() => {
    if (reduced || !status) return;
    if (status === 'correct') {
      Animated.sequence([
        Animated.timing(scale, { toValue: 1.04, duration: 110, useNativeDriver: true }),
        Animated.spring(scale, { toValue: 1, speed: 30, bounciness: 8, useNativeDriver: true }),
      ]).start();
    } else {
      Animated.sequence(
        [6, -6, 4, -4, 0].map((x) => Animated.timing(translateX, { toValue: x, duration: 55, useNativeDriver: true })),
      ).start();
    }
  }, [status, reduced, scale, translateX]);
  return { scale, translateX };
}

// Entrance: fade in while sliding up a little (feedback panel), or pop in
// (results XP). Returns an animated style.
export function useEnterMotion(kind: 'slide' | 'pop' = 'slide') {
  const reduced = useReducedMotion();
  const progress = useAnimatedValue(0);
  useEffect(() => {
    if (reduced) {
      progress.setValue(1);
      return;
    }
    Animated.timing(progress, { toValue: 1, duration: kind === 'slide' ? 180 : 260, useNativeDriver: true }).start();
  }, [reduced, progress, kind]);
  const transform =
    kind === 'slide'
      ? [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }]
      : [{ scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) }];
  return { opacity: progress, transform };
}
