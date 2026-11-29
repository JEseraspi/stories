import { Circle, Group, Path } from '@shopify/react-native-skia';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { nameSubmissionStarFrame } from './nameSubmissionMath';

export type NameSubmissionAnchor = { x: number; y: number };

const star = 'M0 -6 L1.76 -2.43 L5.71 -1.85 L2.85 0.93 L3.53 4.85 L0 3 L-3.53 4.85 L-2.85 0.93 L-5.71 -1.85 L-1.76 -2.43 Z';

function SubmissionStar({ progress, index, anchor }: {
  progress: SharedValue<number>; index: number; anchor: NameSubmissionAnchor;
}) {
  const frame = useDerivedValue(() => nameSubmissionStarFrame(progress.value, index));
  const opacity = useDerivedValue(() => frame.value.opacity);
  const transform = useDerivedValue(() => [
    { translateX: anchor.x + frame.value.x },
    { translateY: anchor.y + frame.value.y },
    { scale: frame.value.scale },
    { rotate: frame.value.rotation },
  ]);
  return <Group opacity={opacity} transform={transform}>
    <Circle cx={0} cy={0} r={10} color="#ffd56b" opacity={0.12} />
    <Path path={star} color="#ffe4a0" />
    <Path path={star} color="#c18b2d" style="stroke" strokeWidth={0.6} />
  </Group>;
}

/** Exactly three small stars; no ambient particles or native interaction. */
export function NameSubmissionStars({ progress, anchor }: {
  progress: SharedValue<number>; anchor: NameSubmissionAnchor;
}) {
  return <Group>{[0, 1, 2].map(index =>
    <SubmissionStar key={index} progress={progress} index={index} anchor={anchor} />)}</Group>;
}
