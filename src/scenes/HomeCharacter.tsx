import { Group, Image, type SkImage, vec } from '@shopify/react-native-skia';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import type { SceneRect } from '@/layout/homeComposition';

import { CharacterPoseStrip } from './CharacterPoseStrip';
import { characterPoseAt } from './characterPoseMath';
import { blinkOpacity } from './homeMotionMath';

type Clock = SharedValue<number>;
const ellipse = (x: number, y: number, rx: number, ry: number) =>
  `M${x - rx} ${y} a${rx} ${ry} 0 1 0 ${rx * 2} 0 a${rx} ${ry} 0 1 0 ${-rx * 2} 0 Z`;

// Normalized to the unchanged 1254-square idle canvases. Only the generated
// eyelids are composited, avoiding fur/feet shimmer from generative pose drift.
const eyeMasks = {
  fox: ellipse(0.684, 0.381, 0.103, 0.083) + ellipse(0.819, 0.328, 0.057, 0.072),
  owl: ellipse(0.354, 0.325, 0.111, 0.142) + ellipse(0.545, 0.395, 0.125, 0.123),
};

export function HomeCharacter({ character, rect, idle, closed, breath, blink, greeting, greetingImage,
  breathAmplitude, curiousImage, curiosityClock, motionEnabled = true }: {
  character: 'fox' | 'owl'; rect: SceneRect; idle: SkImage | null; closed: SkImage | null;
  breath: Clock; blink: Clock; greeting?: Clock; greetingImage?: SkImage | null;
  breathAmplitude?: number;
  curiousImage?: SkImage | null; curiosityClock?: Clock; motionEnabled?: boolean;
}) {
  // Keep the hidden pose clock continuous while greeting takes the foreground;
  // resetting it during a partial fade would visibly snap the head to idle.
  const curiosityPhase = useDerivedValue(() => {
    if (!motionEnabled) return 0;
    const phase = curiosityClock?.value ?? 0;
    return character === 'owl' && phase > 0 ? (phase + 0.5) % 1 : phase;
  });
  const transform = useDerivedValue(() => [
    { scaleY: 1 + (motionEnabled ? breath.value : 0)
      * (breathAmplitude ?? (character === 'fox' ? 0.014 : 0.012)) },
  ]);
  const eyelids = useDerivedValue(() => motionEnabled
    && (!curiousImage || characterPoseAt(curiosityPhase.value, motionEnabled).resting)
    ? blinkOpacity(blink.value) : 0);
  const raisedPaw = useDerivedValue(() => motionEnabled ? greeting?.value ?? 0 : 0);
  const idleOpacity = useDerivedValue(() => 1 - raisedPaw.value);
  return (
    <Group transform={[{ translateX: rect.x }, { translateY: rect.y },
      { scaleX: rect.width }, { scaleY: rect.height }]}>
      <Group origin={vec(0.5, 0.92)} transform={transform}>
        <Group layer clip={{ x: 0, y: 0, width: 1, height: 1 }}>
        <Group opacity={idleOpacity}>
          {curiousImage && curiosityClock
            ? <CharacterPoseStrip image={curiousImage} phase={curiosityPhase} enabled={motionEnabled} />
            : <Image image={idle} x={0} y={0} width={1} height={1} fit="fill" />}
          <Group clip={eyeMasks[character]} opacity={eyelids}>
            <Image image={closed} x={0} y={0} width={1} height={1} fit="fill" />
          </Group>
        </Group>
        {greetingImage && <Image image={greetingImage} x={0} y={0} width={1} height={1}
          fit="fill" opacity={raisedPaw} blendMode="plus" />}
        </Group>
      </Group>
    </Group>
  );
}
