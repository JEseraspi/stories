import { BlurMask, Group, Image, LinearGradient, Path, Rect, type SkImage, vec } from '@shopify/react-native-skia';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import type { SceneRect } from '@/layout/homeComposition';
import { nameDoorPivot } from '@/layout/nameComposition';

import {
  treehouseDoorEdge, treehouseDoorGeometry, treehouseDoorMatrix, treehouseDoorOutline,
} from './treehouseDoorMath';

/** A hinged painted face with a solid arched rim, visible free edge and local
 * shadow. Arrival and reduced-motion settlement remain owned by the caller. */
export function TreehouseDoor({ image, rect, progress }: {
  image: SkImage | null; rect: SceneRect; progress: SharedValue<number>;
}) {
  const matrix = useDerivedValue(() => treehouseDoorMatrix(rect, progress.value));
  const rim = useDerivedValue(() => treehouseDoorOutline(rect, progress.value,
    rect.width * treehouseDoorGeometry.thickness));
  const edge = useDerivedValue(() => treehouseDoorEdge(rect, progress.value));
  const faceShadow = useDerivedValue(() => treehouseDoorOutline(rect, progress.value));
  const depthOpacity = useDerivedValue(() => Math.max(0, Math.min(1, progress.value)));
  const faceShade = useDerivedValue(() => progress.value * 0.2);
  const hingeX = rect.x + rect.width * nameDoorPivot.x;
  const silhouette = treehouseDoorOutline(rect, 0);

  if (image === null) return null;

  return <Group>
    <Group opacity={depthOpacity}>
      <Rect x={hingeX - rect.width * 0.018} y={rect.y + rect.height * 0.23}
        width={rect.width * 0.06} height={rect.height * 0.75}>
        <LinearGradient start={vec(hingeX - rect.width * 0.018, 0)} end={vec(hingeX + rect.width * 0.042, 0)}
          colors={['#160b0300', '#160b03a6', '#160b0300']} />
      </Rect>
      <Group transform={[{ translateX: rect.width * 0.024 }, { translateY: rect.height * 0.012 }]}>
        <Path path={faceShadow} color="#180b0399"><BlurMask blur={rect.width * 0.025} style="normal" /></Path>
      </Group>
      <Path path={rim} color="#633013" />
      <Path path={rim} style="stroke" strokeWidth={rect.width * 0.005} color="#bc762b" />
      <Path path={edge}>
        <LinearGradient start={vec(hingeX, 0)} end={vec(hingeX + rect.width * 0.48, 0)}
          colors={['#3e1d0c', '#94501b', '#d69a49']} positions={[0, 0.75, 1]} />
      </Path>
    </Group>
    <Group matrix={matrix}>
      <Image image={image} {...rect} fit="fill" />
      <Path path={silhouette} opacity={faceShade}>
        <LinearGradient start={vec(hingeX, 0)} end={vec(rect.x + rect.width * 0.88, 0)}
          colors={['#1d1005', '#4c260b00']} />
      </Path>
    </Group>
  </Group>;
}
