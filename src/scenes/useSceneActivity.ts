import { useEffect, useState } from 'react';
import { AccessibilityInfo, AppState } from 'react-native';

/** Be static until the OS preference is known, and react to changes mid-session. */
export function useSceneActivity(enabled: boolean, gentleMotion: boolean) {
  const [reduceMotion, setReduceMotion] = useState(true);
  const [foreground, setForeground] = useState(AppState.currentState === 'active');

  useEffect(() => {
    let mounted = true;
    let receivedChange = false;
    const preference = AccessibilityInfo.addEventListener('reduceMotionChanged', value => {
      receivedChange = true;
      setReduceMotion(value);
    });
    void AccessibilityInfo.isReduceMotionEnabled().then(value => {
      if (mounted && !receivedChange) setReduceMotion(value);
    }).catch(() => { /* Keep the static fallback if the OS query fails. */ });
    const lifecycle = AppState.addEventListener('change', state => {
      setForeground(state === 'active');
    });
    return () => {
      mounted = false;
      preference.remove();
      lifecycle.remove();
    };
  }, []);

  return {
    motionEnabled: enabled && gentleMotion && foreground && !reduceMotion,
    foreground,
  };
}
