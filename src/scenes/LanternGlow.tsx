import { Circle, Group, RadialGradient, vec } from '@shopify/react-native-skia';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { sampleLanternGlow } from './lanternGlowMath';

/** Local light over the painted star, inside the same swinging group as its
 * sprite. Its transparent edge fades before reaching surrounding UI. */
export function LanternGlow({ x, y, width, height, phase, clock, motionEnabled }: {
  x: number; y: number; width: number; height: number; phase: number;
  clock: SharedValue<number>; motionEnabled: boolean;
}) {
  const frame = useDerivedValue(() => sampleLanternGlow(clock.value, phase, motionEnabled));
  const opacity = useDerivedValue(() => frame.value.opacity);
  const radius = useDerivedValue(() => width * frame.value.radiusScale);
  // Normalized source anchor is the luminous star, not the long hanging chain.
  const center = vec(x + width * 0.5, y + height * 0.71);
  return <Group opacity={opacity}>
    <Circle cx={center.x} cy={center.y} r={radius}>
      <RadialGradient c={center} r={radius}
        colors={['#fff8dd7a', '#ffe6a566', '#ffc26b20', '#ffc26b00']}
        positions={[0, 0.3, 0.66, 1]} />
    </Circle>
  </Group>;
}
