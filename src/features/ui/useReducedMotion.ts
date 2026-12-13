import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

// The system "reduce motion" setting (SPEC §8.9): when it is on, nothing on
// screen moves; colour, icon and text changes stay. False until the setting
// has been read, so a first render never animates by mistake either way.
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (active) setReduced(enabled);
      })
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => {
      active = false;
      sub.remove();
    };
  }, []);
  return reduced;
}
