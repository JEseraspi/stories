import { useState } from 'react';
import { Image, View, type ImageSourcePropType } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { nativeCharacterPoseAt } from './characterPoseMath';

/** One baked, alpha-preserving pose at full opacity; no Skia or fonts needed. */
export function NativeCharacterPoseStrip({ source, fallbackSource, size, phase, enabled, testID }: {
  source: ImageSourcePropType; fallbackSource: ImageSourcePropType; size: number;
  phase: SharedValue<number>; enabled: boolean; testID?: string;
}) {
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const first = useAnimatedStyle(() => {
    const frame = nativeCharacterPoseAt(phase.value, enabled);
    const column = frame % 4, row = Math.floor(frame / 4);
    return { opacity: ready ? 1 : 0, transform: [
      { translateX: column === 0 ? 0 : -column * size }, { translateY: row === 0 ? 0 : -row * size },
    ] };
  });
  return <View testID={testID} pointerEvents="none" accessible={false}
    accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
    style={{ width: size, height: size, overflow: 'hidden' }}>
    {(!ready || failed) && <Image testID={testID ? `${testID}-fallback` : undefined}
      source={fallbackSource} accessible={false} resizeMode="stretch"
      style={{ position: 'absolute', width: size, height: size }} />}
    {!failed && <>
      <Animated.Image testID={testID ? `${testID}-atlas` : undefined} source={source}
        accessible={false} resizeMode="stretch"
        onLoad={() => setReady(true)} onError={() => setFailed(true)}
        style={[{ position: 'absolute', width: size * 4, height: size * 4 }, first]} />
    </>}
  </View>;
}
