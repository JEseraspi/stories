import { usePathname } from 'expo-router';
import { createContext, type PropsWithChildren, useCallback, useContext, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, ReduceMotion, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { useSceneActivity } from '@/scenes/useSceneActivity';
import { LoadingMotionContext } from '@/ui/loading/loadingMotion';
import { PageLoadingScreen } from '@/ui/loading/PageLoadingScreen';

import { useSettings } from './SettingsProvider';

/** A bounded page-change presentation, independent of navigation or asset completion. */
export const pageTransitionDuration = 1600;
export const pageTransitionStaticDuration = 300;

const PageTransitionContext = createContext<() => void>(() => {});

/** Local screen changes (such as Name → Home) share the route presentation. */
export function usePageTransition() {
  return useContext(PageTransitionContext);
}

function PageTransitionOverlay({ transition, motionEnabled, onComplete }: {
  transition: number; motionEnabled: boolean; onComplete: (transition: number) => void;
}) {
  // Every occurrence starts opaque, including after a previous overlay faded out.
  const opacity = useSharedValue(1);
  const fade = useAnimatedStyle(() => ({ opacity: opacity.value }));
  useEffect(() => {
    cancelAnimation(opacity);
    opacity.set(1);
    if (motionEnabled) {
      // useSceneActivity already observes the live OS preference. Reanimated's
      // startup preference must not skip the hold and hide this screen instantly.
      opacity.set(withDelay(pageTransitionDuration - 150,
        withTiming(0, { duration: 150, reduceMotion: ReduceMotion.Never }), ReduceMotion.Never));
    }
    const timeout = setTimeout(() => onComplete(transition),
      motionEnabled ? pageTransitionDuration : pageTransitionStaticDuration);
    return () => { clearTimeout(timeout); cancelAnimation(opacity); };
  }, [motionEnabled, onComplete, opacity, transition]);

  return <Animated.View testID="page-transition" accessibilityViewIsModal
    style={[StyleSheet.absoluteFill, styles.overlay, motionEnabled ? fade : { opacity: 1 }]}>
    <PageLoadingScreen message="Turning the page…"
      duration={motionEnabled ? pageTransitionDuration - 150 : pageTransitionStaticDuration} />
  </Animated.View>;
}

export function PageTransitionProvider({ children }: PropsWithChildren) {
  const pathname = usePathname();
  const { settings } = useSettings();
  const { motionEnabled, foreground } = useSceneActivity(true, settings.gentleMotion);
  const [presentation, setPresentation] = useState({ pathname, sequence: 0, transition: null as number | null });
  const showTransition = useCallback(() => {
    setPresentation(current => {
      const sequence = current.sequence + 1;
      return { ...current, sequence, transition: sequence };
    });
  }, []);
  const finishTransition = useCallback((transition: number) => {
    setPresentation(current => current.transition === transition ? { ...current, transition: null } : current);
  }, []);

  // Adjust only this component's state before committing a changed route. Children
  // keep their identity, and no effect adds an extra visible destination frame.
  if (presentation.pathname !== pathname) {
    const sequence = presentation.sequence + 1;
    setPresentation({ pathname, sequence, transition: foreground ? sequence : null });
  } else if (!foreground && presentation.transition !== null) {
    setPresentation({ ...presentation, transition: null });
  }
  const { transition } = presentation;

  const visible = transition !== null && foreground;
  return (
    <PageTransitionContext value={showTransition}>
      <LoadingMotionContext value={settings.gentleMotion}>
        <View style={styles.root}>
          <View style={styles.root} pointerEvents={visible ? 'none' : 'auto'}
            accessibilityElementsHidden={visible} importantForAccessibility={visible ? 'no-hide-descendants' : 'auto'}>
            {children}
          </View>
          {visible && <PageTransitionOverlay key={transition} transition={transition}
            motionEnabled={motionEnabled} onComplete={finishTransition} />}
        </View>
      </LoadingMotionContext>
    </PageTransitionContext>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  overlay: { zIndex: 100, backgroundColor: '#091426' },
});
