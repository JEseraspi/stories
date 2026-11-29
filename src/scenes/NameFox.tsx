import { Group, Image, type SkImage, vec } from '@shopify/react-native-skia';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import type { SceneRect } from '@/layout/homeComposition';

import { CharacterPoseStrip } from './CharacterPoseStrip';
import { characterPoseAt } from './characterPoseMath';
import { blinkOpacity } from './homeMotionMath';
import { nameFoxBreathAmplitude, nameFoxMotionFrame, nameFoxPawBaseline } from './nameFoxMotion';

type Clock = SharedValue<number>;
const ellipse = (cx: number, cy: number, rx: number, ry: number) =>
  `M${(cx - rx) / 1254} ${cy / 1254} a${rx / 1254} ${ry / 1254} 0 1 0 ${rx * 2 / 1254} 0 a${rx / 1254} ${ry / 1254} 0 1 0 ${-rx * 2 / 1254} 0 Z`;
// The caped Name/Story Map fox has different eyes from Home's uncaped fox.
const eyeMask = ellipse(758, 469, 85, 74) + ellipse(955, 402, 57, 68);

/** Grounded authored curiosity poses, with the existing welcome taking priority. */
export function NameFox({ rect, idle, closed, greetingImage, curiousImage, curiosityClock,
  breath, blink, greeting, idleClock, motionEnabled }: {
  rect: SceneRect; idle: SkImage | null; closed: SkImage | null; greetingImage: SkImage | null;
  curiousImage: SkImage | null; curiosityClock: Clock;
  breath: Clock; blink: Clock; greeting: Clock; idleClock: Clock; motionEnabled: boolean;
}) {
  const frame = useDerivedValue(() => nameFoxMotionFrame(breath.value, idleClock.value,
    greeting.value, motionEnabled, greetingImage !== null));
  const transform = useDerivedValue(() => [
    { scaleY: 1 + frame.value.breath * nameFoxBreathAmplitude },
    { skewX: frame.value.lean },
  ]);
  const raisedPaw = useDerivedValue(() => frame.value.greeting);
  const idleOpacity = useDerivedValue(() => 1 - frame.value.greeting);
  const curiosityPhase = useDerivedValue(() => motionEnabled ? curiosityClock.value : 0);
  const eyelids = useDerivedValue(() => {
    const resting = curiousImage === null || characterPoseAt(curiosityPhase.value, motionEnabled).resting;
    return motionEnabled && resting ? blinkOpacity(blink.value) : 0;
  });
  return <Group transform={[{ translateX: rect.x }, { translateY: rect.y },
    { scaleX: rect.width }, { scaleY: rect.height }]}>
    <Group origin={vec(0.5, nameFoxPawBaseline)} transform={transform}>
      <Group layer clip={{ x: 0, y: 0, width: 1, height: 1 }}>
      <Group opacity={idleOpacity}>
        {curiousImage !== null
          ? <CharacterPoseStrip image={curiousImage} phase={curiosityPhase} enabled={motionEnabled} />
          : <Image image={idle} x={0} y={0} width={1} height={1} fit="fill" />}
        <Group clip={eyeMask} opacity={eyelids}>
          <Image image={closed} x={0} y={0} width={1} height={1} fit="fill" />
        </Group>
      </Group>
      {greetingImage !== null && <Image image={greetingImage} x={0} y={0} width={1} height={1}
        fit="fill" opacity={raisedPaw} blendMode="plus" />}
      </Group>
    </Group>
  </Group>;
}
