import { useEffect } from 'react';
import {
  cancelAnimation, Easing, ReduceMotion, useSharedValue, withRepeat, withTiming,
} from 'react-native-reanimated';

/** Callers supply the live useSceneActivity gate, including OS reduced motion.
 * Avoid Reanimated's cached startup preference becoming a second, stale gate. */
export function useAmbientCycle(enabled: boolean, duration: number,
  mode: 'ping-pong' | 'loop' = 'ping-pong') {
  const value = useSharedValue(0);
  useEffect(() => {
    cancelAnimation(value);
    value.set(0);
    if (enabled) {
      value.set(withRepeat(
        withTiming(1, {
          duration: mode === 'loop' ? duration : duration / 2,
          easing: mode === 'loop' ? Easing.linear : Easing.inOut(Easing.sin),
          reduceMotion: ReduceMotion.Never,
        }),
        -1,
        mode === 'ping-pong',
        undefined,
        ReduceMotion.Never,
      ));
    }
    return () => cancelAnimation(value);
  }, [duration, enabled, mode, value]);
  return value;
}
