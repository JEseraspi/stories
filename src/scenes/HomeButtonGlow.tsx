import { BlurMask, Circle, Group, RoundedRect } from '@shopify/react-native-skia';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import {
  buttonBloomOpacity, buttonGlowPadding, buttonLightFrame, buttonLightSeeds, type ButtonLightSeed,
} from './buttonGlowMath';
import { motion } from './motion';
import { useAmbientCycle } from './useAmbientCycle';
import { SceneCanvas } from './SceneCanvas';

function LightMote({ clock, seed, width, height }: {
  clock: SharedValue<number>; seed: ButtonLightSeed; width: number; height: number;
}) {
  const frame = useDerivedValue(() => buttonLightFrame(clock.value, seed, width, height));
  const transform = useDerivedValue(() => [
    { translateX: frame.value.x }, { translateY: frame.value.y },
  ]);
  const opacity = useDerivedValue(() => frame.value.opacity);
  return <Group transform={transform} opacity={opacity}>
    <Circle cx={0} cy={0} r={7} color="#ffd060" opacity={0.18} />
    <Circle cx={0} cy={0} r={seed.radius} color="#fff5cb" />
    {seed.sparkle && <Group>
      <RoundedRect x={-0.6} y={-4.5} width={1.2} height={9} r={0.6} color="#fff7d9" />
      <RoundedRect x={-3.4} y={-0.5} width={6.8} height={1} r={0.5} color="#ffe5a3" />
    </Group>}
  </Group>;
}

/** Hover light moves around a stationary button, never along its border. */
export function HomeButtonGlow({ width, height, active, motionEnabled }: {
  width: number; height: number; active: boolean; motionEnabled: boolean;
}) {
  const animated = active && motionEnabled && width > 0 && height > 0;
  const clock = useAmbientCycle(animated, motion.halo, 'loop');
  const bloom = useDerivedValue(() => animated ? buttonBloomOpacity(clock.value) : 1);
  // An invisible optional halo must not hold a browser graphics context.
  if (!active || width <= 0 || height <= 0) return null;

  return (
    <SceneCanvas style={{ position: 'absolute', left: -buttonGlowPadding, top: -buttonGlowPadding,
      width: width + buttonGlowPadding * 2, height: height + buttonGlowPadding * 2 }}>
      <Group opacity={bloom}>
        <RoundedRect x={buttonGlowPadding - 2} y={buttonGlowPadding - 2}
          width={width + 4} height={height + 4} r={36} color="#ffbd35" opacity={0.68}>
          <BlurMask blur={13} style="normal" />
        </RoundedRect>
        <RoundedRect x={buttonGlowPadding} y={buttonGlowPadding}
          width={width} height={height} r={34} color="#ffe99b">
          <BlurMask blur={5} style="normal" />
        </RoundedRect>
      </Group>
      {animated && buttonLightSeeds.map((seed, index) =>
        <LightMote key={index} clock={clock} seed={seed} width={width} height={height} />)}
    </SceneCanvas>
  );
}
