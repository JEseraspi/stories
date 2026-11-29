import { useEffect } from 'react';
import { cancelAnimation, Easing, ReduceMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { useAmbientCycle } from './useAmbientCycle';

/** Visual elapsed time only; resource readiness and navigation stay independent. */
export function useLoadingProgress(motionEnabled: boolean, duration?: number) {
  const loop = useAmbientCycle(motionEnabled && duration === undefined, 2400, 'loop');
  const bounded = useSharedValue(0);
  useEffect(() => {
    cancelAnimation(bounded);
    bounded.set(motionEnabled ? 0 : 1);
    if (motionEnabled && duration !== undefined) {
      bounded.set(withTiming(1, { duration, easing: Easing.linear, reduceMotion: ReduceMotion.Never }));
    }
    return () => cancelAnimation(bounded);
  }, [bounded, duration, motionEnabled]);
  return duration === undefined ? loop : bounded;
}
