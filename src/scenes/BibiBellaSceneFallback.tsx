import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { bibiBellaAssets } from '@/content/bibiBellaAssets';
import { bibiBellaPoseFrame, getBibiBellaComposition, type BibiBellaRect } from '@/layout/bibiBellaComposition';

import type { BibiBellaSceneProps } from './BibiBellaScene.types';
import { BibiBellaAtmosphereFallback } from './BibiBellaAtmosphereFallback';
import { bibiBellaCharacterMotion } from './bibiBellaCharacterMotion';
import { bibiBellaLighting, bibiBellaProp, gardenCamera } from './bibiBellaEnvironment';
import { useBibiBellaMotion } from './useBibiBellaMotion';

function PaintedFriend({ character, rect, clock, breath, reaction, enabled, sceneId, selectedChoiceId, complete }: {
  character: 'bibi' | 'bella'; rect: BibiBellaRect; clock: SharedValue<number>; breath: SharedValue<number>;
  reaction: SharedValue<number>; enabled: boolean; sceneId: string; selectedChoiceId: string | undefined; complete: boolean;
}) {
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const atlasStyle = useAnimatedStyle(() => {
    const frame = bibiBellaPoseFrame(clock.value, reaction.value, enabled, sceneId, selectedChoiceId, character, complete);
    return { opacity: ready ? 1 : 0, transform: [
      { translateX: -(frame % 4) * rect.width }, { translateY: -Math.floor(frame / 4) * rect.height },
    ] };
  });
  const bodyStyle = useAnimatedStyle(() => {
    const p = bibiBellaCharacterMotion(clock.value, breath.value, reaction.value, enabled,
      sceneId, selectedChoiceId, character, rect.width, complete);
    return { transform: [{ translateX: p.x }, { translateY: p.y }, { rotate: `${p.rotation}rad` },
      { scaleX: p.scaleX }, { scaleY: p.scaleY }] };
  });
  const shadowStyle = useAnimatedStyle(() => {
    const p = bibiBellaCharacterMotion(clock.value, breath.value, reaction.value, enabled,
      sceneId, selectedChoiceId, character, rect.width, complete);
    return { opacity: p.shadowOpacity, transform: [{ translateX: p.x }, { scaleX: p.shadowScale }] };
  });
  return <>
    <Animated.View style={[{ position: 'absolute', left: rect.x + rect.width * 0.28,
      top: rect.y + rect.height * (478 / 512 - 0.024), width: rect.width * 0.44,
      height: rect.height * 0.048, borderRadius: rect.width, backgroundColor: '#0a160b' }, shadowStyle]} />
    <Animated.View testID={`story-${character}`} style={[{ position: 'absolute', left: rect.x, top: rect.y,
    width: rect.width, height: rect.height, overflow: 'hidden', transformOrigin: '50% 93.359375%' }, bodyStyle]}>
    {(!ready || failed) && <Image source={bibiBellaAssets[`bibi-bella.${character}.idle`]} accessible={false}
      resizeMode="stretch" style={StyleSheet.absoluteFill} />}
    {!failed && <Animated.Image source={bibiBellaAssets[`bibi-bella.${character}.poses`]} accessible={false}
      resizeMode="stretch" onLoad={() => setReady(true)} onError={() => setFailed(true)}
      style={[{ position: 'absolute', left: 0, top: 0, width: rect.width * 4, height: rect.height * 4 }, atlasStyle]} />}
  </Animated.View></>;
}

function SceneProp({ composition, reaction, enabled, choice }: {
  composition: ReturnType<typeof getBibiBellaComposition>; reaction: SharedValue<number>; enabled: boolean; choice: string | undefined;
}) {
  const { dewdrop, bibi } = composition;
  const dropStyle = useAnimatedStyle(() => {
    const p = bibiBellaProp(reaction.value, enabled, choice);
    return { opacity: p.dropOpacity, transform: [{ scale: p.dropScale }] };
  });
  const cupStyle = useAnimatedStyle(() => {
    const p = bibiBellaProp(reaction.value, enabled, choice);
    return { opacity: p.cupOpacity, transform: [{ translateY: p.cupY }] };
  });
  return choice === 'leaf-cup' ? <Animated.Image testID="story-leaf-cup" accessible={false}
    source={bibiBellaAssets['bibi-bella.leaf-cup']} resizeMode="contain"
    style={[{ position: 'absolute', left: dewdrop.x - bibi.width * 0.14,
      top: dewdrop.y - bibi.width * 0.18, width: bibi.width * 0.28, height: bibi.width * 0.28 }, cupStyle]} />
    : <Animated.View testID="story-dewdrop" style={[{ position: 'absolute', left: dewdrop.x - dewdrop.radius,
      top: dewdrop.y - dewdrop.radius, width: dewdrop.radius * 2, height: dewdrop.radius * 2 }, dropStyle]}>
      <Svg width={dewdrop.radius * 2} height={dewdrop.radius * 2} aria-hidden focusable={false}>
        <Circle cx={dewdrop.radius} cy={dewdrop.radius} r={Math.max(0, dewdrop.radius - 1)}
          fill="#d0f8ff" fillOpacity={0.75} stroke="#fff4c4" strokeWidth={1.5} />
        <Circle cx={dewdrop.radius * 0.7} cy={dewdrop.radius * 0.6} r={dewdrop.radius * 0.25} fill="#ffffff" />
      </Svg>
    </Animated.View>;
}

function GoodnightKiss({ width, height, reaction, enabled }: {
  width: number; height: number; reaction: SharedValue<number>; enabled: boolean;
}) {
  const style = useAnimatedStyle(() => {
    const p = bibiBellaProp(reaction.value, enabled, 'blow-kiss');
    return { opacity: p.kissOpacity, transform: [{ translateX: p.kissX }, { translateY: p.kissY }] };
  });
  const scale = Math.min(width / 650, height / 400);
  return <Animated.View testID="story-goodnight-kiss" style={[{ position: 'absolute',
    left: width * 0.46 - 25 * scale, top: height * 0.52 - 12 * scale }, style]}>
    <Svg width={50 * scale} height={40 * scale} viewBox="-25 -12 50 40" aria-hidden focusable={false}>
      <Path d="M 0 5 C -20 -13 -25 4 0 23 C 25 4 20 -13 0 5 Z" fill="#ffc1c8" />
    </Svg>
  </Animated.View>;
}

/** Browser/GPU recovery keeps real painted frames and reachable external controls. */
export function BibiBellaSceneFallback(props: BibiBellaSceneProps) {
  const { motionEnabled, clock, breath, drift, reaction, entrance } = useBibiBellaMotion(props);
  const composition = getBibiBellaComposition(props.width, props.height, props.sceneId);
  const { plate } = composition;
  const cameraStyle = useAnimatedStyle(() => {
    const p = gardenCamera(drift.value, motionEnabled, props.width, props.height);
    return { transform: [{ translateX: p.x }, { translateY: p.y }] };
  });
  const entranceStyle = useAnimatedStyle(() => ({ opacity: 0.4 + entrance.value * 0.6 }));
  return <View testID="bibi-bella-scenery" pointerEvents="none" accessible={false} accessibilityElementsHidden
    importantForAccessibility="no-hide-descendants" style={[styles.root, { width: composition.width, height: composition.height }]}>
    <Animated.View testID="story-scene-arrival" style={[StyleSheet.absoluteFill, entranceStyle]}>
    <Animated.View testID="story-garden-motion" style={[{ position: 'absolute', left: plate.x, top: plate.y,
      width: plate.width, height: plate.height }, cameraStyle]}>
    <Image accessible={false} source={bibiBellaAssets['bibi-bella.garden']} resizeMode="stretch"
      style={StyleSheet.absoluteFill} />
    <View testID="story-garden-atmosphere" style={[StyleSheet.absoluteFill, { opacity: props.narrating ? 0.55 : 1 }]}>
      <BibiBellaAtmosphereFallback width={plate.width} height={plate.height}
      clock={clock} enabled={motionEnabled} sceneId={props.sceneId} /></View>
    </Animated.View>
    <View style={[StyleSheet.absoluteFill, { backgroundColor: bibiBellaLighting(props.sceneId) }]} />
    {props.sceneId === 'dewdrop' && <SceneProp composition={composition} reaction={reaction}
      enabled={motionEnabled} choice={props.selectedChoiceId} />}
    {(['bibi', 'bella'] as const).map(character => <PaintedFriend key={character} character={character}
      rect={composition[character]} clock={clock} breath={breath} reaction={reaction} enabled={motionEnabled}
      sceneId={props.sceneId} selectedChoiceId={props.selectedChoiceId} complete={props.phase === 'complete'} />)}
    {props.selectedChoiceId === 'blow-kiss' && <GoodnightKiss width={props.width} height={props.height}
      reaction={reaction} enabled={motionEnabled} />}
    </Animated.View>
  </View>;
}

const styles = StyleSheet.create({ root: { overflow: 'hidden', backgroundColor: '#112a35' } });
