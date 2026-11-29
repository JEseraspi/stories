import { useEffect, useRef } from 'react';
import { cancelAnimation, Easing, useSharedValue, withTiming } from 'react-native-reanimated';

import { motion } from './motion';

/** name.fox.start: a short visual acknowledgment, independent of save outcome.
 * No completion callback owns navigation, success, or another submission. */
export function useNameSubmission(submitting: boolean, enabled: boolean) {
  const consumed = useRef(false);
  const progress = useSharedValue(1);

  useEffect(() => {
    cancelAnimation(progress);
    progress.set(1);
    let frame: number | undefined;
    if (!submitting) {
      consumed.current = false;
    } else if (!enabled) {
      // Backgrounding or reduced motion consumes this visual occurrence. It
      // must not spring to life when the foreground/preference changes later.
      consumed.current = true;
    } else if (!consumed.current) {
      frame = requestAnimationFrame(() => {
        consumed.current = true;
        progress.set(0);
        progress.set(withTiming(1, { duration: motion.nameSubmitFeedback, easing: Easing.linear }));
      });
    }
    return () => {
      if (frame !== undefined) cancelAnimationFrame(frame);
      cancelAnimation(progress);
    };
  }, [enabled, progress, submitting]);

  return progress;
}
