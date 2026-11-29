import { useId } from 'react';
import { Image, StyleSheet, View, type ImageSourcePropType } from 'react-native';
import Svg, { Defs, Ellipse, LinearGradient, Rect, Stop } from 'react-native-svg';

import { homeAssets } from '@/content/homeAssets';
import { nameAssets } from '@/content/nameAssets';
import { getHomeComposition, getValleyTransform, type SceneRect } from '@/layout/homeComposition';
import { getNameBackgroundTransform, getNameComposition, mapNameArtworkRect, nameDoorArtwork, nameDoorPivot } from '@/layout/nameComposition';

import { getVisibleLanterns } from './homeEnvironmentConfig';
import { motion } from './motion';
import { NativeCharacterPoseStrip } from './NativeCharacterPoseStrip';
import { useAmbientCycle } from './useAmbientCycle';

type Props = { width: number; height: number; bottomInset: number; motionEnabled?: boolean };

function StillCharacter({ source, strip, rect, testID, motionEnabled = false }: {
  source: ImageSourcePropType; strip?: ImageSourcePropType; rect: SceneRect; testID: string; motionEnabled?: boolean;
}) {
  const phase = useAmbientCycle(motionEnabled && strip !== undefined, motion.characterCuriosity, 'loop');
  return <View testID={`${testID}-placement`}
    style={{ position: 'absolute', left: rect.x, top: rect.y, width: rect.width, height: rect.height }}>
    <Svg width={rect.width} height={rect.height} style={StyleSheet.absoluteFill} focusable={false} aria-hidden>
      <Ellipse cx={rect.width * 0.58} cy={rect.height * 0.936} rx={rect.width * 0.39}
        ry={rect.height * 0.027} fill="#08111a" opacity={0.48} />
    </Svg>
    {strip !== undefined && motionEnabled
      ? <NativeCharacterPoseStrip testID={testID} source={strip} fallbackSource={source}
        size={rect.width} phase={phase} enabled={motionEnabled} />
      : <Image testID={testID} source={source} accessible={false} resizeMode="stretch"
        style={{ width: rect.width, height: rect.height }} />}
  </View>;
}

/** Bundled illustrations retain their scene transforms without a graphics context. */
export function HomeSceneFallback({ width, height, bottomInset, motionEnabled = false }: Props) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const cover = getValleyTransform(width, height);
  const composition = getHomeComposition(width, height, bottomInset);
  const lanterns = getVisibleLanterns( -cover.x / cover.scale, (width - cover.x) / cover.scale);
  return <View testID="home-scene-fallback" pointerEvents="none" accessible={false}
    accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
    style={[StyleSheet.absoluteFill, { overflow: 'hidden', backgroundColor: '#09172d' }]}>
    <Image testID="home-fallback-plate" source={homeAssets['home.valley.wide.motion']}
      accessible={false} resizeMode="stretch" style={{ position: 'absolute', left: cover.x, top: cover.y,
        width: cover.artWidth * cover.scale, height: cover.artHeight * cover.scale }} />
    {lanterns.map(lamp => <Image key={lamp.phase} source={homeAssets['home.star-lantern']} accessible={false}
      resizeMode="stretch" style={{ position: 'absolute', left: cover.x + lamp.x * cover.scale,
        top: cover.y + lamp.y * cover.scale, width: lamp.width * cover.scale, height: lamp.height * cover.scale }} />)}
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} focusable={false} aria-hidden>
      <Defs><LinearGradient id={`home-fallback-shade-${id}`} x1="0%" y1="0%" x2="0%" y2="100%">
        <Stop offset="0%" stopColor="#061127" stopOpacity={0.2} />
        <Stop offset="25%" stopColor="#061127" stopOpacity={0.73} />
        <Stop offset="60%" stopColor="#061127" stopOpacity={0.13} />
        <Stop offset="100%" stopColor="#061127" stopOpacity={0} />
      </LinearGradient></Defs>
      <Rect width={width} height={height} fill={`url(#home-fallback-shade-${id})`} />
    </Svg>
    <StillCharacter testID="home-fallback-fox" rect={composition.fox} source={homeAssets['home.fox.idle']}
      strip={homeAssets['home.fox.curiosity.native']} motionEnabled={motionEnabled} />
    <StillCharacter testID="home-fallback-owl" rect={composition.owl} source={homeAssets['home.owl.idle']}
      strip={homeAssets['home.owl.curiosity.native']} motionEnabled={motionEnabled} />
  </View>;
}

/** The static arrival is already open; input and save behavior remain in NameScreen. */
export function NameSceneFallback({ width, height, bottomInset, motionEnabled = false }: Props) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const composition = getNameComposition(width, height, bottomInset);
  const plate = getNameBackgroundTransform(width, height);
  const door = mapNameArtworkRect(nameDoorArtwork, plate);
  return <View testID="name-scene-fallback" pointerEvents="none" accessible={false}
    accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
    style={[StyleSheet.absoluteFill, { overflow: 'hidden', backgroundColor: '#09172d' }]}>
    <Image testID="name-fallback-plate" source={nameAssets['name.treehouse.wide']}
      accessible={false} resizeMode="stretch" style={{ position: 'absolute', left: plate.x, top: plate.y,
        width: plate.artWidth * plate.scale, height: plate.artHeight * plate.scale }} />
    <Image testID="name-fallback-door" source={nameAssets['name.door']} accessible={false} resizeMode="stretch"
      style={{ position: 'absolute', left: door.x, top: door.y, width: door.width, height: door.height,
        transformOrigin: `${nameDoorPivot.x * 100}% 50%`,
        transform: [{ perspective: door.width * 5 }, { rotateY: '-64deg' }] }} />
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} focusable={false} aria-hidden>
      <Defs><LinearGradient id={`name-fallback-shade-${id}`} x1="0%" y1="0%" x2="0%" y2="100%">
        <Stop offset="0%" stopColor="#061027" stopOpacity={0.19} />
        <Stop offset="28%" stopColor="#061027" stopOpacity={0.06} />
        <Stop offset="64%" stopColor="#09142c" stopOpacity={0} />
        <Stop offset="100%" stopColor="#0b112b" stopOpacity={0.33} />
      </LinearGradient></Defs>
      <Rect width={width} height={height} fill={`url(#name-fallback-shade-${id})`} />
    </Svg>
    {composition.lanterns.map(lamp => <Image key={lamp.phase} source={homeAssets['home.star-lantern']} accessible={false}
      resizeMode="stretch" style={{ position: 'absolute', left: lamp.x, top: lamp.y,
        width: lamp.width, height: lamp.height }} />)}
    <StillCharacter testID="name-fallback-fox" rect={composition.fox} source={nameAssets['name.fox.idle']}
      strip={nameAssets['name.fox.curious.native']} motionEnabled={motionEnabled} />
  </View>;
}
