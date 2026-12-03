import { type ReactNode, useEffect, useState } from 'react';
import { Keyboard, StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import type { ChildProfile } from '@/game/profile';
import { usePageTransition } from '@/providers/PageTransitionProvider';
import { motion } from '@/scenes/motion';
import { useSceneActivity } from '@/scenes/useSceneActivity';
import HomeEntry from '@/ui/home/HomeEntry';

import NameEntry from './NameEntry';

type Props = {
  profile: ChildProfile | null;
  active: boolean;
  saving: boolean;
  saveError: string | null;
  onSubmit: (nickname: string) => Promise<boolean>;
  musicControl?: ReactNode;
  onRestingChange?: (resting: boolean) => void;
  onOpenSettings?: () => void;
  onOpenStoryMap?: () => void;
  gentleMotion?: boolean;
  largerText?: boolean;
  inkArt?: boolean;
};

/** A successful save publishes Home immediately. Only the outgoing scenery is
 * retained briefly for its nod/fade; no animation callback controls the profile. */
export function WelcomePresentation({ profile, active, saving, saveError, onSubmit,
  musicControl, onRestingChange, onOpenSettings, onOpenStoryMap, gentleMotion = true, largerText = false, inkArt = false }: Props) {
  const [startedAtName] = useState(profile === null);
  const showPageTransition = usePageTransition();
  const [retired, setRetired] = useState(false);
  const opacity = useSharedValue(1);
  const { motionEnabled } = useSceneActivity(active, gentleMotion);
  const leaving = profile !== null && startedAtName;
  const fade = useAnimatedStyle(() => ({ opacity: opacity.value }));

  useEffect(() => {
    if (leaving) showPageTransition();
  }, [leaving, showPageTransition]);

  useEffect(() => {
    if (!leaving) return;
    Keyboard.dismiss();
    opacity.set(motionEnabled ? withTiming(0, { duration: motion.sceneTransition }) : 0);
    const cleanup = setTimeout(() => setRetired(true), motionEnabled ? motion.sceneTransition : 0);
    return () => { clearTimeout(cleanup); cancelAnimation(opacity); };
  }, [leaving, motionEnabled, opacity]);

  return (
    <View style={styles.root}>
      {profile && <HomeEntry active={active} nickname={profile.nickname}
        gentleMotion={gentleMotion} largerText={largerText} inkArt={inkArt} musicControl={musicControl}
        {...(onOpenStoryMap ? { onOpenStoryMap } : {})}
        {...(onOpenSettings ? { onOpenSettings } : {})} {...(onRestingChange ? { onRestingChange } : {})} />}
      {startedAtName && !retired && (!leaving || motionEnabled) && (
        <Animated.View style={[StyleSheet.absoluteFill, fade]} pointerEvents={leaving ? 'none' : 'auto'}
          accessibilityElementsHidden={leaving} importantForAccessibility={leaving ? 'no-hide-descendants' : 'auto'}>
          <NameEntry active={active} saving={saving || leaving} saveError={saveError}
            gentleMotion={gentleMotion} largerText={largerText} inkArt={inkArt} musicControl={musicControl} onSubmit={onSubmit} />
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({ root: { flex: 1, backgroundColor: '#09172d' } });
