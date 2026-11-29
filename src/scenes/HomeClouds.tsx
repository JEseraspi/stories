import { Group, Image, type SkImage } from '@shopify/react-native-skia';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { homeEnvironment } from './homeEnvironmentConfig';
import { periodicOffset } from './homeMotionMath';

type CloudBank = { x: number; y: number; width: number; height: number; phase: number; drift: number; opacity: number };

function Cloud({ bank, image, clock }: { bank: CloudBank; image: SkImage | null; clock: SharedValue<number> }) {
  const transform = useDerivedValue(() => [
    { translateX: periodicOffset(clock.value, bank.phase) * bank.drift },
    { translateY: periodicOffset(clock.value, bank.phase + 0.25) * 3 },
  ]);
  return <Group transform={transform} opacity={bank.opacity}>
    <Image image={image} x={bank.x} y={bank.y} width={bank.width} height={bank.height} fit="fill" />
  </Group>;
}

/** Reuse one cloud texture at three depths without moving the background plate. */
export function HomeClouds({ image, clock }: { image: SkImage | null; clock: SharedValue<number> }) {
  const config = homeEnvironment;
  return <Group clip={config.sky}>
    {config.clouds.map((bank, index) => <Cloud key={index} bank={bank} image={image} clock={clock} />)}
  </Group>;
}
