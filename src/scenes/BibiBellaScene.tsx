import { Circle, Group, Image, Oval, Path, Rect, useImage, type SkImage } from '@shopify/react-native-skia';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { bibiBellaAssets } from '@/content/bibiBellaAssets';
import { bibiBellaPoseFrame, getBibiBellaComposition, type BibiBellaRect } from '@/layout/bibiBellaComposition';

import type { BibiBellaSceneProps } from './BibiBellaScene.types';
import { BibiBellaSceneFallback } from './BibiBellaSceneFallback';
import { BibiBellaAtmosphere } from './BibiBellaAtmosphere';
import { bibiBellaCharacterMotion } from './bibiBellaCharacterMotion';
import { bibiBellaLighting, bibiBellaProp, gardenCamera } from './bibiBellaEnvironment';
import { SceneCanvas } from './SceneCanvas';
import { useBibiBellaMotion } from './useBibiBellaMotion';
import { useStaticCanvasRefresh } from './useStaticCanvasRefresh';

export type { BibiBellaSceneProps } from './BibiBellaScene.types';

function PaintedFriend({ image, rect, character, clock, breath, reaction, enabled, sceneId, selectedChoiceId, complete }: {
  image: SkImage; rect: BibiBellaRect; character: 'bibi' | 'bella'; clock: SharedValue<number>; breath: SharedValue<number>;
  reaction: SharedValue<number>; enabled: boolean; sceneId: string; selectedChoiceId: string | undefined; complete: boolean;
}) {
  const transform = useDerivedValue(() => {
    const frame = bibiBellaPoseFrame(clock.value, reaction.value, enabled, sceneId, selectedChoiceId, character, complete);
    return [{ translateX: -(frame % 4) * rect.width }, { translateY: -Math.floor(frame / 4) * rect.height }];
  });
  const movement = useDerivedValue(() => {
    const p = bibiBellaCharacterMotion(clock.value, breath.value, reaction.value, enabled,
      sceneId, selectedChoiceId, character, rect.width, complete);
    return [{ translateX: p.x }, { translateY: p.y }, { rotate: p.rotation }, { scaleX: p.scaleX }, { scaleY: p.scaleY }];
  });
  const shadow = useDerivedValue(() => bibiBellaCharacterMotion(clock.value, breath.value, reaction.value,
    enabled, sceneId, selectedChoiceId, character, rect.width, complete));
  const shadowTransform = useDerivedValue(() => [{ translateX: rect.x + rect.width / 2 + shadow.value.x },
    { translateY: rect.y + rect.height * 478 / 512 }, { scaleX: shadow.value.shadowScale }]);
  const shadowOpacity = useDerivedValue(() => shadow.value.shadowOpacity);
  return <>
    <Group transform={shadowTransform} opacity={shadowOpacity}>
      <Oval x={-rect.width * 0.22} y={-rect.height * 0.024} width={rect.width * 0.44} height={rect.height * 0.048} color="#0a160b" />
    </Group>
    <Group transform={[{ translateX: rect.x }, { translateY: rect.y }]}>
    <Group transform={movement} origin={{ x: rect.width / 2, y: rect.height * 478 / 512 }}>
      <Group clip={{ x: 0, y: 0, width: rect.width, height: rect.height }}>
        <Group transform={transform}><Image image={image} x={0} y={0}
          width={rect.width * 4} height={rect.height * 4} fit="fill" /></Group>
      </Group>
    </Group>
  </Group></>;
}

function SceneProp({ composition, reaction, enabled, choice, cup }: {
  composition: ReturnType<typeof getBibiBellaComposition>; reaction: SharedValue<number>; enabled: boolean; choice: string | undefined;
  cup: SkImage | null;
}) {
  const { dewdrop, bibi } = composition;
  const state = useDerivedValue(() => bibiBellaProp(reaction.value, enabled, choice));
  const dropTransform = useDerivedValue(() => [{ scale: state.value.dropScale }]);
  const dropOpacity = useDerivedValue(() => state.value.dropOpacity);
  const cupTransform = useDerivedValue(() => [{ translateY: state.value.cupY }]);
  const cupOpacity = useDerivedValue(() => state.value.cupOpacity);
  return choice === 'leaf-cup' && cup ? <Group transform={cupTransform} opacity={cupOpacity}><Image image={cup}
    x={dewdrop.x - bibi.width * 0.14} y={dewdrop.y - bibi.width * 0.18}
    width={bibi.width * 0.28} height={bibi.width * 0.28} fit="contain" /></Group>
    : <Group transform={dropTransform} origin={{ x: dewdrop.x, y: dewdrop.y }} opacity={dropOpacity}>
      <Circle cx={dewdrop.x} cy={dewdrop.y} r={dewdrop.radius} color="#d0f8ffbf" />
      <Circle cx={dewdrop.x - dewdrop.radius * 0.3} cy={dewdrop.y - dewdrop.radius * 0.4}
        r={dewdrop.radius * 0.25} color="white" />
    </Group>;
}

function GoodnightKiss({ width, height, reaction, enabled }: {
  width: number; height: number; reaction: SharedValue<number>; enabled: boolean;
}) {
  const transform = useDerivedValue(() => {
    const p = bibiBellaProp(reaction.value, enabled, 'blow-kiss');
    return [{ translateX: width * 0.46 + p.kissX }, { translateY: height * 0.52 + p.kissY },
      { scale: Math.min(width / 650, height / 400) }];
  });
  const opacity = useDerivedValue(() => bibiBellaProp(reaction.value, enabled, 'blow-kiss').kissOpacity);
  return <Group transform={transform} opacity={opacity}><Path
    path="M 0 5 C -20 -13 -25 4 0 23 C 25 4 20 -13 0 5 Z" color="#ffc1c8" /></Group>;
}

/** Native Skia scenery consumes committed state; frames never advance gameplay. */
export function BibiBellaScene(props: BibiBellaSceneProps) {
  const { motionEnabled, clock, breath, drift, reaction, entrance } = useBibiBellaMotion(props);
  const composition = getBibiBellaComposition(props.width, props.height, props.sceneId);
  const garden = useImage(bibiBellaAssets['bibi-bella.garden']);
  const bibi = useImage(bibiBellaAssets['bibi-bella.bibi.poses']);
  const bella = useImage(bibiBellaAssets['bibi-bella.bella.poses']);
  const leafCup = useImage(bibiBellaAssets['bibi-bella.leaf-cup']);
  const cameraTransform = useDerivedValue(() => {
    const p = gardenCamera(drift.value, motionEnabled, props.width, props.height);
    return [{ translateX: p.x }, { translateY: p.y }];
  });
  const arrival = useDerivedValue(() => 0.4 + entrance.value * 0.6);
  const { canvasRef, refresh } = useStaticCanvasRefresh(motionEnabled,
    JSON.stringify([props.width, props.height, props.sceneId, props.phase, props.selectedChoiceId]));
  useEffect(() => { refresh(); }, [garden, bibi, bella, leafCup, refresh]);
  if (!garden || !bibi || !bella) return <BibiBellaSceneFallback {...props} />;
  const { plate } = composition;
  return <View testID="bibi-bella-scenery" pointerEvents="none" accessible={false} accessibilityElementsHidden
    importantForAccessibility="no-hide-descendants" style={{ width: composition.width, height: composition.height }}>
    <SceneCanvas ref={canvasRef} style={StyleSheet.absoluteFill} fallback={<BibiBellaSceneFallback {...props} />}>
      <Group opacity={arrival}>
      <Group transform={cameraTransform}>
        <Image image={garden} x={plate.x} y={plate.y} width={plate.width} height={plate.height} fit="fill" />
        <Group opacity={props.narrating ? 0.55 : 1}
          transform={[{ translateX: plate.x }, { translateY: plate.y }, { scale: plate.width / 1672 }]}>
          <BibiBellaAtmosphere clock={clock} enabled={motionEnabled} sceneId={props.sceneId} />
        </Group>
      </Group>
      <Rect x={0} y={0} width={composition.width} height={composition.height}
        color={bibiBellaLighting(props.sceneId)} />
      {props.sceneId === 'dewdrop' && <SceneProp composition={composition} reaction={reaction}
        enabled={motionEnabled} choice={props.selectedChoiceId} cup={leafCup} />}
      {(['bibi', 'bella'] as const).map(character => <PaintedFriend key={character}
        image={character === 'bibi' ? bibi : bella} character={character} rect={composition[character]}
        clock={clock} breath={breath} reaction={reaction} enabled={motionEnabled} sceneId={props.sceneId}
        selectedChoiceId={props.selectedChoiceId} complete={props.phase === 'complete'} />)}
      {props.selectedChoiceId === 'blow-kiss' && <GoodnightKiss width={props.width} height={props.height}
        reaction={reaction} enabled={motionEnabled} />}
      </Group>
    </SceneCanvas>
  </View>;
}
