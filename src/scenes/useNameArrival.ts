import { useEffect, useRef } from 'react';
import {
  cancelAnimation, Easing, useSharedValue, withDelay, withSequence, withTiming,
} from 'react-native-reanimated';

import { motion } from './motion';

/** name.fox.welcome is a raised-paw pose crossfade, not a multi-frame wave.
 * Purely visual once-per-entry arrival. Cancellation settles the open door;
 * no completion callback, timer, resize or foreground event advances the UI. */
export function useNameArrival(enabled: boolean, ready: boolean, entering = true) {
  const played = useRef(false);
  const doorOpen = useSharedValue(enabled && entering ? 0 : 1);
  const greeting = useSharedValue(0);

  useEffect(() => {
    cancelAnimation(doorOpen);
    cancelAnimation(greeting);
    greeting.set(0);
    doorOpen.set(played.current || !enabled || !entering ? 1 : 0);
    let frame: number | undefined;

    if (enabled && entering && ready && !played.current) {
      doorOpen.set(0);
      // StrictMode can cancel an unused setup without consuming the arrival.
      frame = requestAnimationFrame(() => {
        played.current = true;
        doorOpen.set(withTiming(1, {
          duration: motion.nameDoorOpen, easing: Easing.inOut(Easing.cubic),
        }));
        greeting.set(withDelay(motion.nameDoorOpen * 0.7, withSequence(
          withTiming(1, { duration: motion.nameWelcomeIn, easing: Easing.out(Easing.quad) }),
          withDelay(motion.nameWelcomeHold, withTiming(0, { duration: motion.nameWelcomeOut })),
        )));
      });
    }

    return () => {
      if (frame !== undefined) cancelAnimationFrame(frame);
      cancelAnimation(doorOpen);
      cancelAnimation(greeting);
    };
  }, [doorOpen, enabled, entering, greeting, ready]);

  return { doorOpen, greeting };
}
