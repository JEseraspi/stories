import { Group, Image, type SkImage } from '@shopify/react-native-skia';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { characterPoseAt } from './characterPoseMath';

/** Four registered square cells, drawn in the caller's normalized sprite space.
 * Frame zero is the original idle artwork; clocks never own semantic state. */
export function CharacterPoseStrip({ image, phase, enabled }: {
  image: SkImage; phase: SharedValue<number>; enabled: boolean;
}) {
  const pose = useDerivedValue(() => characterPoseAt(phase.value, enabled));
  const first = useDerivedValue(() => [{ translateX: -pose.value.from }]);
  const second = useDerivedValue(() => [{ translateX: -pose.value.to }]);
  const opacity = useDerivedValue(() => pose.value.mix);
  const firstOpacity = useDerivedValue(() => 1 - pose.value.mix);
  return <Group clip={{ x: 0, y: 0, width: 1, height: 1 }} layer>
    <Group transform={first} opacity={firstOpacity}>
      <Image image={image} x={0} y={0} width={4} height={1} fit="fill" />
    </Group>
    <Group transform={second} opacity={opacity} blendMode="plus">
      <Image image={image} x={0} y={0} width={4} height={1} fit="fill" />
    </Group>
  </Group>;
}
