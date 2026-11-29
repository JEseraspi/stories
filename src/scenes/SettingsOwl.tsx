import { Group, Image, Shadow, type SkImage, vec } from '@shopify/react-native-skia';
import { useDerivedValue } from 'react-native-reanimated';

import type { SceneRect } from '@/layout/homeComposition';

import { CharacterPoseStrip } from './CharacterPoseStrip';
import { characterPoseAt } from './characterPoseMath';
import { motion } from './motion';
import {
  settingsOwlBlinkPeriod, settingsOwlEyeMask, settingsOwlMotionFrame, type SettingsOwlFrame,
} from './settingsOwlMath';
import { useAmbientCycle } from './useAmbientCycle';

export type SettingsOwlProps = {
  idle: SkImage;
  closed: SkImage | null;
  curious?: SkImage | null;
  rect: SceneRect;
  frame: SettingsOwlFrame;
  motionEnabled: boolean;
};

/** settings.room: authored curiosity and breathing stay grounded at the book.
 * Resting blinks replace only the eyes of the registered original idle pose. */
export function SettingsOwl({ idle, closed, curious = null, rect, frame, motionEnabled }: SettingsOwlProps) {
  const breath = useAmbientCycle(motionEnabled, motion.owlBreath);
  const blink = useAmbientCycle(motionEnabled && closed !== null, settingsOwlBlinkPeriod, 'loop');
  const curiosity = useAmbientCycle(motionEnabled && curious !== null, motion.characterCuriosity, 'loop');
  const closedAvailable = closed !== null;
  const pose = useDerivedValue(() => settingsOwlMotionFrame(breath.value, blink.value,
    motionEnabled, closedAvailable));
  const transform = useDerivedValue(() => [
    { scaleX: pose.value.scaleX }, { scaleY: pose.value.scaleY },
  ]);
  const curiousAvailable = curious !== null;
  const eyelids = useDerivedValue(() => pose.value.eyelids
    * (!curiousAvailable || characterPoseAt(curiosity.value, motionEnabled).resting ? 1 : 0));

  return <Group transform={[{ translateX: rect.x }, { translateY: rect.y },
    { scaleX: rect.width }, { scaleY: rect.height }]}>
    <Group origin={vec(frame.feet.x, frame.feet.y)} transform={transform}>
      {curious !== null ? <CharacterPoseStrip image={curious} phase={curiosity} enabled={motionEnabled} />
        : <Image image={idle} x={0} y={0} width={1} height={1} fit="fill">
          <Shadow dx={0.016} dy={0.01} blur={0.022} color="#21121930" />
        </Image>}
      {closed !== null && <Group clip={settingsOwlEyeMask(frame)} opacity={eyelids}>
        <Image image={closed} x={0} y={0} width={1} height={1} fit="fill" />
      </Group>}
    </Group>
  </Group>;
}
