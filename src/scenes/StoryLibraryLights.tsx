import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';

import { getStoryLibraryLights, sampleStoryLibraryGlow } from '@/layout/storyLibraryComposition';

import { motion } from './motion';
import { useAmbientCycle } from './useAmbientCycle';

function LampGlow({ lamp, cycle, motionEnabled }: {
  lamp: ReturnType<typeof getStoryLibraryLights>[number]; cycle: SharedValue<number>; motionEnabled: boolean;
}) {
  const glowStyle = useAnimatedStyle(() => {
    const frame = sampleStoryLibraryGlow(cycle.value, lamp.phase, motionEnabled);
    return { opacity: frame.opacity, transform: [{ scale: frame.scale }] };
  });
  const diameter = lamp.radius * 2;
  return <Animated.View testID={`library-lamp-${lamp.id}`} style={[styles.glow, {
    left: lamp.x - lamp.radius, top: lamp.y - lamp.radius, width: diameter, height: diameter,
  }, glowStyle]}>
    <Svg width={diameter} height={diameter} viewBox="0 0 100 100" focusable={false} aria-hidden>
      <Defs>
        <RadialGradient id={`library-glow-${lamp.id}`} cx="50%" cy="50%" rx="50%" ry="50%">
          <Stop offset="0%" stopColor="#fff8d4" stopOpacity={0.9} />
          <Stop offset="20%" stopColor="#ffe18d" stopOpacity={0.65} />
          <Stop offset="50%" stopColor="#ffc45d" stopOpacity={0.3} />
          <Stop offset="100%" stopColor="#ffb340" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={50} cy={50} r={50} fill={`url(#library-glow-${lamp.id})`} />
    </Svg>
  </Animated.View>;
}

/** Bounded, noninteractive halos over the stars painted into the same cover crop. */
export function StoryLibraryLights({ width, height, motionEnabled }: {
  width: number; height: number; motionEnabled: boolean;
}) {
  const cycle = useAmbientCycle(motionEnabled, motion.libraryLamps, 'loop');
  const lights = getStoryLibraryLights(width, height);
  return <View testID="story-library-lights" pointerEvents="none" accessible={false}
    accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.layer}>
    {lights.map(lamp => <LampGlow key={lamp.id} lamp={lamp} cycle={cycle} motionEnabled={motionEnabled} />)}
  </View>;
}

const styles = StyleSheet.create({
  layer: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  glow: { position: 'absolute' },
});
