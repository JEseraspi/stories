import { Group, Image, type SkImage } from '@shopify/react-native-skia';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import type { getNameBackgroundTransform } from '@/layout/nameComposition';

import { getNameCloudLayout, nameCloudOffset } from './nameAmbienceMath';

type Clock = SharedValue<number>;
type Plate = ReturnType<typeof getNameBackgroundTransform>;

function DriftingCloud({ image, clock, x, y, width, height, drift, phase = 0,
  opacity, motionEnabled }: {
  image: SkImage | null; clock: Clock; x: number; y: number; width: number; height: number;
  drift: number; phase?: number; opacity: number; motionEnabled: boolean;
}) {
  const transform = useDerivedValue(() => [
    { translateX: nameCloudOffset(clock.value, phase, drift, motionEnabled) },
  ]);
  return <Group transform={transform} opacity={opacity}>
    <Image image={image} x={x} y={y} width={width} height={height} fit="fill" />
  </Group>;
}

/** Cloud sprites retain their complete transparent edges in the sky opening. */
export function NameAmbience({ sceneryWidth, bottom, plate,
  sceneryClock, cloud, motionEnabled }: {
  sceneryWidth: number; bottom: number; plate: Plate;
  sceneryClock: Clock; cloud: SkImage | null; motionEnabled: boolean;
}) {
  const cloudLayout = getNameCloudLayout(sceneryWidth, bottom, plate);
  return <Group>
    {cloudLayout && <Group transform={[{ translateX: plate.x }, { translateY: plate.y }, { scale: plate.scale }]}>
      <DriftingCloud image={cloud} clock={sceneryClock} {...cloudLayout}
        opacity={0.42} motionEnabled={motionEnabled} />
    </Group>}
  </Group>;
}
