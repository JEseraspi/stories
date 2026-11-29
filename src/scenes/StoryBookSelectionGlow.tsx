import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { bookSelectionLightFrame } from './bookSelectionGlowMath';
import { buttonBloomOpacity, buttonLightSeeds, type ButtonLightSeed } from './buttonGlowMath';
import { motion } from './motion';
import { useAmbientCycle } from './useAmbientCycle';

function SelectionLight({ storyId, index, seed, clock, width, height }: {
  storyId: string; index: number; seed: ButtonLightSeed; clock: SharedValue<number>; width: number; height: number;
}) {
  const lightStyle = useAnimatedStyle(() => {
    const frame = bookSelectionLightFrame(clock.value, seed, width, height);
    return { opacity: frame.opacity, transform: [{ translateX: frame.x }, { translateY: frame.y }] };
  });
  const radius = seed.radius * 0.8;
  return <Animated.View testID={`book-selection-light-${storyId}-${index}`} style={[styles.light, lightStyle]}>
    <View style={styles.lightHalo} />
    <View style={[styles.lightCore, { left: -radius, top: -radius, width: radius * 2, height: radius * 2 }]} />
    {seed.sparkle && <View testID={`book-selection-star-${storyId}-${index}`}>
      <View style={styles.starVertical} /><View style={styles.starHorizontal} />
    </View>}
  </Animated.View>;
}

/** The selected cover shares Play's breathing gold light without moving its bounds. */
export function StoryBookSelectionGlow({ storyId, width, height, motionEnabled }: {
  storyId: string; width: number; height: number; motionEnabled: boolean;
}) {
  const validSize = Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0;
  const animated = motionEnabled && validSize;
  const clock = useAmbientCycle(animated, motion.halo, 'loop');
  const bloomStyle = useAnimatedStyle(() => ({ opacity: animated ? buttonBloomOpacity(clock.value) : 1 }));
  if (!validSize) return null;

  return <View testID={`book-selection-glow-${storyId}`} pointerEvents="none" accessible={false}
    aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
    style={[styles.layer, { width, height }]}>
    <Animated.View testID={`book-selection-bloom-${storyId}`} style={[styles.bloom, bloomStyle]} />
    {animated && buttonLightSeeds.map((seed, index) => <SelectionLight key={index} storyId={storyId}
      index={index} seed={seed} clock={clock} width={width} height={height} />)}
  </View>;
}

const styles = StyleSheet.create({
  layer: { position: 'absolute', left: 0, top: 0, overflow: 'visible' },
  bloom: { ...StyleSheet.absoluteFill, borderRadius: 9, borderWidth: 1, borderColor: '#fff0aa',
    boxShadow: '0 0 9px 2px #ffc14b99, inset 0 0 5px #ffe3a080' },
  light: { position: 'absolute', left: 0, top: 0, width: 0, height: 0 },
  lightHalo: { position: 'absolute', left: -5, top: -5, width: 10, height: 10,
    borderRadius: 5, backgroundColor: '#ffd1662e' },
  lightCore: { position: 'absolute', borderRadius: 2, backgroundColor: '#fff5cb' },
  starVertical: { position: 'absolute', left: -0.45, top: -2.5, width: 0.9, height: 5,
    borderRadius: 0.45, backgroundColor: '#fff7d9' },
  starHorizontal: { position: 'absolute', left: -2.2, top: -0.45, width: 4.4, height: 0.9,
    borderRadius: 0.45, backgroundColor: '#ffe5a3' },
});
