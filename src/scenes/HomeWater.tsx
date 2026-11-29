import { Group, Path } from '@shopify/react-native-skia';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { periodicOffset } from './homeMotionMath';
import { homeWater, waterOutlinePath } from './homeWaterConfig';

type Clock = SharedValue<number>;

function Ripple({ x, y, width, phase, clock }: {
  x: number; y: number; width: number; phase: number; clock: Clock;
}) {
  const transform = useDerivedValue(() => [
    { translateX: periodicOffset(clock.value, phase) * 10 },
    { translateY: ((clock.value + phase) % 1) * 18 },
    { scaleX: 0.85 + ((clock.value + phase) % 1) * 0.25 },
  ]);
  const opacity = useDerivedValue(() => Math.sin(((clock.value + phase) % 1) * Math.PI) * 0.72);
  const path = `M${x} ${y} q${width * 0.25} -4 ${width * 0.5} 0 t${width * 0.5} 0`;
  return <Group transform={transform} origin={{ x: x + width / 2, y }} opacity={opacity}>
    <Path path={path} style="stroke" strokeWidth={6} strokeCap="round" color="#b7e7ff" opacity={0.14} />
    <Path path={path} style="stroke" strokeWidth={2.2} strokeCap="round" color="#e0f6ff" />
  </Group>;
}

function Flow({ path, phase, clock }: { path: string; phase: number; clock: Clock }) {
  const start = useDerivedValue(() => Math.max(0, ((clock.value * 3 + phase) % 1) * 1.3 - 0.3));
  const end = useDerivedValue(() => Math.min(1, ((clock.value * 3 + phase) % 1) * 1.3));
  const opacity = useDerivedValue(() => Math.sin(((clock.value * 3 + phase) % 1) * Math.PI) * 0.6);
  return <Group opacity={opacity}>
    <Path path={path} start={start} end={end} style="stroke" strokeWidth={5} strokeCap="round" color="#b2e7ff" opacity={0.18} />
    <Path path={path} start={start} end={end} style="stroke" strokeWidth={2.4} strokeCap="round" color="#e6f8ff" />
  </Group>;
}

/** Fixed per-pool and per-ribbon clips contain every animated stroke and cap. */
export function HomeWater({ clock }: { clock: Clock }) {
  const config = homeWater;
  return <Group>
    {config.pools.map((pool, poolIndex) => <Group key={pool.id} clip={waterOutlinePath(pool.outline)}>
      {pool.ripples.map((ripple, index) => <Ripple key={index} {...ripple}
        phase={poolIndex * 0.23 + index * 0.47} clock={clock} />)}
    </Group>)}
    {config.falls.map(fall => <Group key={fall.id} clip={waterOutlinePath(fall.outline)}>
      <Flow path={fall.path} phase={fall.phase} clock={clock} />
    </Group>)}
  </Group>;
}
