import { useId } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import Svg, { ClipPath, Defs, Ellipse, G, Image as SvgImage } from 'react-native-svg';

import { loadingAssets } from '@/content/loadingAssets';

import { motion } from './motion';
import { useAmbientCycle } from './useAmbientCycle';

/** A relaxed blink early enough to appear during a short page transition. */
export function loadingFoxBlink(phase: number, enabled: boolean) {
  'worklet';
  if (!enabled || !Number.isFinite(phase)) return 0;
  const elapsed = phase * motion.foxBlink - 740;
  if (elapsed < 0 || elapsed >= 220) return 0;
  if (elapsed < 80) return elapsed / 80;
  if (elapsed < 120) return 1;
  return (220 - elapsed) / 100;
}

/** Only the generated eyelids move; the flattened book and scenery stay fixed.
 * SVG's centered slice is the same transform as the background Image's cover. */
export function LoadingFoxEyes({ width, height, motionEnabled }: {
  width: number; height: number; motionEnabled: boolean;
}) {
  const phase = useAmbientCycle(motionEnabled, motion.foxBlink, 'loop');
  const style = useAnimatedStyle(() => ({ opacity: loadingFoxBlink(phase.value, motionEnabled) }));
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  return <Animated.View testID="loading-fox-eyelids" pointerEvents="none" accessible={false}
    accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
    style={[StyleSheet.absoluteFill, style]}>
    <Svg width={width} height={height} viewBox="0 0 1586 992" preserveAspectRatio="xMidYMid slice"
      focusable={false} aria-hidden>
      <Defs><ClipPath id={`loading-fox-eyes-${id}`}>
        <Ellipse cx={284} cy={480} rx={37} ry={32} />
        <Ellipse cx={365} cy={469} rx={24} ry={27} />
      </ClipPath></Defs>
      <G clipPath={`url(#loading-fox-eyes-${id})`}>
        <SvgImage href={loadingAssets.blink} x={0} y={0} width={1586} height={992} />
      </G>
    </Svg>
  </Animated.View>;
}
