import { useState } from 'react';
import { Image, type ImageSourcePropType, StyleSheet, View } from 'react-native';

import type { SceneRect } from '@/layout/homeComposition';

import { SettingsRoomEffects } from './SettingsRoomEffects';

/** Effects wait for the bundled landscape plate to decode. */
export function SettingsRoom({ width, height, artwork, transform, motionEnabled, protectedAreas }: {
  width: number; height: number;
  artwork: { source: ImageSourcePropType; width: number; height: number };
  transform: { x: number; y: number; scale: number };
  motionEnabled: boolean; protectedAreas: readonly SceneRect[];
}) {
  const [ready, setReady] = useState(false);
  return <View testID="settings-background" pointerEvents="none" accessible={false}
    accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.background}>
    <Image testID="settings-room-image" accessible={false} source={artwork.source} resizeMode="stretch"
      onLoad={() => setReady(true)} style={{ position: 'absolute', left: transform.x, top: transform.y,
        width: artwork.width * transform.scale, height: artwork.height * transform.scale }} />
    {ready && <SettingsRoomEffects width={width} height={height} transform={transform}
      motionEnabled={motionEnabled} protectedAreas={protectedAreas} />}
  </View>;
}

const styles = StyleSheet.create({
  background: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
});
