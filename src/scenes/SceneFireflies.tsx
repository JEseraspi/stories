import { Circle, Group, RadialGradient, vec } from '@shopify/react-native-skia';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { sampleFirefly, type SceneFirefly, type FireflyLayout } from './fireflyMath';

type Clock = SharedValue<number>;

function AnimatedFirefly({ fly, clock }: { fly: SceneFirefly; clock: Clock }) {
  const frame = useDerivedValue(() => sampleFirefly(fly, clock.value, true));
  const transform = useDerivedValue(() => [
    { translateX: frame.value.x }, { translateY: frame.value.y },
  ]);
  const opacity = useDerivedValue(() => frame.value.opacity);
  return <Group transform={transform} opacity={opacity}>
    <FireflyLight fly={fly} />
  </Group>;
}

function StaticFirefly({ fly }: { fly: SceneFirefly }) {
  const frame = sampleFirefly(fly, 0, false);
  return <Group transform={[{ translateX: frame.x }, { translateY: frame.y }]} opacity={frame.opacity}>
    <FireflyLight fly={fly} />
  </Group>;
}

function FireflyLight({ fly }: { fly: SceneFirefly }) {
  return <Group>
    <Circle cx={0} cy={0} r={fly.haloRadius}>
      <RadialGradient c={vec(0, 0)} r={fly.haloRadius}
        colors={['#ffdf8ca6', '#ffd05b33', '#ffd05b00']} positions={[0, 0.3, 1]} />
    </Circle>
    <Circle cx={0} cy={0} r={fly.radius} color="#ffe99d" />
    <Circle cx={-fly.radius * 0.15} cy={-fly.radius * 0.2} r={fly.radius * 0.45} color="#fffceb" />
  </Group>;
}

/** Far/middle lights sit behind the character; nearby lights pass in front of
 * the foreground scenery. Every layer uses the same protected flight bounds. */
export function SceneFireflies({ layout, foreground = false, clock, motionEnabled }: {
  layout: FireflyLayout; foreground?: boolean;
  clock: Clock; motionEnabled: boolean;
}) {
  return <Group clip={layout.clip}>
    {layout.flies.filter(fly => (fly.depth === 'near') === foreground).map(fly =>
      motionEnabled ? <AnimatedFirefly key={fly.phase} fly={fly} clock={clock} />
        : <StaticFirefly key={fly.phase} fly={fly} />)}
  </Group>;
}

