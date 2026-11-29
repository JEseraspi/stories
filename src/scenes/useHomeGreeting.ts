import { useEffect, useRef } from 'react';
import {
  cancelAnimation, Easing, useSharedValue, withDelay, withSequence, withTiming,
} from 'react-native-reanimated';

import { motion } from './motion';

/** A visual greeting once per Home entry; no navigation or audio completion. */
export function useHomeGreeting(enabled: boolean, ready: boolean) {
  const played = useRef(false);
  const opacity = useSharedValue(0);
  useEffect(() => {
    cancelAnimation(opacity);
    opacity.set(0);
    let startFrame: number | undefined;
    if (enabled && ready && !played.current) {
      // Deferring one frame also makes StrictMode's setup/cleanup/setup safe.
      startFrame = requestAnimationFrame(() => {
        played.current = true;
        opacity.set(withSequence(
          withTiming(1, { duration: motion.greetingIn, easing: Easing.out(Easing.quad) }),
          withDelay(motion.greetingHold, withTiming(0, { duration: motion.greetingOut })),
        ));
      });
    }
    return () => {
      if (startFrame !== undefined) cancelAnimationFrame(startFrame);
      cancelAnimation(opacity);
    };
  }, [enabled, opacity, ready]);
  return opacity;
}
