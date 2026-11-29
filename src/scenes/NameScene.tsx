import {
  Group, Image, LinearGradient, Rect,
  type SkImage, useImage, vec,
} from '@shopify/react-native-skia';
import { StyleSheet, View } from 'react-native';
import { useEffect } from 'react';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { homeAssets } from '@/content/homeAssets';
import { nameAssets } from '@/content/nameAssets';
import {
  getNameBackgroundTransform, getNameComposition, nameDoorArtwork,
} from '@/layout/nameComposition';
import type { SceneRect } from '@/layout/homeComposition';

import { CharacterGroundShadow } from './CharacterGroundShadow';
import { LanternGlow } from './LanternGlow';
import { lanternSwingAngle } from './lanternGlowMath';
import { motion } from './motion';
import { NameAmbience } from './NameAmbience';
import { SceneFireflies } from './SceneFireflies';
import { getNameAmbienceLayout } from './nameAmbienceMath';
import { NameFox } from './NameFox';
import { NameSky } from './NameSky';
import { NameSubmissionStars, type NameSubmissionAnchor } from './NameSubmissionStars';
import { NameSceneFallback } from './HomeNameFallback';
import { nameSubmissionNod } from './nameSubmissionMath';
import { getNameSkyLayout } from './nameSkyMath';
import { useAmbientCycle } from './useAmbientCycle';
import { useStaticCanvasRefresh } from './useStaticCanvasRefresh';
import { useNameArrival } from './useNameArrival';
import { useNameSubmission } from './useNameSubmission';
import { TreehouseDoor } from './TreehouseDoor';
import { SceneCanvas } from './SceneCanvas';

export type NameSceneProps = {
  width: number;
  height: number;
  bottomInset: number;
  motionEnabled: boolean;
  entering?: boolean;
  submitting?: boolean;
  submissionAnchor?: NameSubmissionAnchor;
  sceneryTop?: number;
  protectedBrand?: SceneRect;
  protectedForm?: SceneRect;
};

type Clock = SharedValue<number>;

/** Decode the single landscape plate independently of native controls. */
function TreehousePlate({ width, height, onReady }: {
  width: number; height: number; onReady: () => void;
}) {
  const image = useImage(nameAssets['name.treehouse.wide']);
  useEffect(() => { if (image !== null) onReady(); }, [image, onReady]);
  return <Image image={image} x={0} y={0} width={width} height={height} fit="fill" />;
}

function EntryLantern({ image, x, y, width, height, phase, clock, motionEnabled }: {
  image: SkImage | null; x: number; y: number; width: number; height: number;
  phase: number; clock: Clock; motionEnabled: boolean;
}) {
  const transform = useDerivedValue(() => [
    { rotate: lanternSwingAngle(clock.value, phase, 0.12, motionEnabled) },
  ]);
  return <Group origin={vec(x + width / 2, y)} transform={transform}>
    <Image image={image} x={x} y={y} width={width} height={height} fit="fill" />
    {image !== null && <LanternGlow x={x} y={y} width={width} height={height}
      phase={phase} clock={clock} motionEnabled={motionEnabled} />}
  </Group>;
}

/** name.treehouse: decorative presentation only. Native text, name input
 * and the action remain usable while this one-shot arrival is loading/playing. */
export function NameScene({ width, height, bottomInset, motionEnabled,
  entering = true, submitting = false, submissionAnchor, sceneryTop = 220,
  protectedBrand, protectedForm }: NameSceneProps) {
  const fox = useImage(nameAssets['name.fox.idle']);
  const foxBlink = useImage(nameAssets['name.fox.blink']);
  const foxCurious = useImage(nameAssets['name.fox.curious']);
  const foxGreeting = useImage(nameAssets['name.fox.welcome']);
  const lantern = useImage(homeAssets['home.star-lantern']);
  const door = useImage(nameAssets['name.door']);
  const cloud = useImage(motionEnabled ? homeAssets['home.cloud'] : null);
  const moving = motionEnabled && !submitting;
  const { canvasRef, refresh } = useStaticCanvasRefresh(moving,
    JSON.stringify([width, height, protectedBrand, protectedForm]));
  useEffect(() => { refresh(); }, [refresh, fox, foxBlink, foxCurious, foxGreeting, lantern, door, cloud]);
  const breath = useAmbientCycle(moving, motion.foxBreath);
  const blink = useAmbientCycle(moving && foxBlink !== null, motion.foxBlink, 'loop');
  const curiosity = useAmbientCycle(moving && foxCurious !== null, motion.characterCuriosity, 'loop');
  const ambience = useAmbientCycle(moving, motion.fireflies, 'loop');
  const scenery = useAmbientCycle(moving, motion.scenery, 'loop');
  const invitation = useAmbientCycle(moving, motion.nameFoxInvitation, 'loop');
  const arrival = useNameArrival(moving, fox !== null && foxGreeting !== null && door !== null, entering);
  const submission = useNameSubmission(submitting, motionEnabled);
  const nod = useDerivedValue(() => [
    { scaleY: 1 - nameSubmissionNod(submission.value) * 0.035 },
    { rotate: nameSubmissionNod(submission.value) * 0.014 },
  ]);
  const composition = getNameComposition(width, height, bottomInset);
  const plate = getNameBackgroundTransform(width, height);
  const sky = getNameSkyLayout({ width, height, plate, sceneryTop,
    ...(protectedBrand ? { protectedBrand } : {}),
    sceneryWidth: composition.sceneryWidth, baseline: composition.baseline });
  const brand = protectedBrand ?? {
    x: width * 0.52 / 2 - 105, y: 14, width: 210, height: sceneryTop - 26,
  };
  const form = protectedForm ?? { x: width * 0.52, y: 0, width: width * 0.48, height };
  const fireflies = getNameAmbienceLayout({ sceneryWidth: composition.sceneryWidth, height,
    protectedAreas: [brand, form, composition.foxFace,
      ...composition.lanterns.map(item => ({ x: item.x - 12, y: 0,
        width: item.width + 24, height: item.y + item.height + 12 })),
    ].map(area => ({ x: area.x - 10, y: area.y - 10,
      width: area.width + 20, height: area.height + 20 })),
  });
  // Door and jamb share this same source-to-screen transform. Pixel anchors
  // are authored against the landscape plate; resizing never starts another arrival.
  const doorRect = nameDoorArtwork;

  return <><View pointerEvents="none" accessible={false} accessibilityElementsHidden
    importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>
    <SceneCanvas ref={canvasRef} style={StyleSheet.absoluteFill}
      fallback={<NameSceneFallback width={width} height={height} bottomInset={bottomInset} motionEnabled={moving} />}>
      <Rect x={0} y={0} width={width} height={height} color="#09172d" />
      <Group transform={[{ translateX: plate.x }, { translateY: plate.y }, { scale: plate.scale }]}>
        <TreehousePlate
          width={plate.artWidth} height={plate.artHeight} onReady={refresh} />
        <TreehouseDoor image={door} rect={doorRect} progress={arrival.doorOpen} />
      </Group>
      <Rect x={0} y={0} width={width} height={height}>
        <LinearGradient start={vec(0, 0)} end={vec(0, height)}
          colors={['#06102730', '#06102710', '#09142c00', '#0b112b55']}
          positions={[0, 0.28, 0.64, 1]} />
      </Rect>
      <NameSky layout={sky} clock={ambience} motionEnabled={moving} />
      <NameAmbience sceneryWidth={composition.sceneryWidth}
        bottom={composition.baseline - 12} plate={plate}
        sceneryClock={scenery} cloud={cloud} motionEnabled={moving} />
      <SceneFireflies layout={fireflies} clock={ambience} motionEnabled={moving} />
      {composition.lanterns.map(item => <EntryLantern key={item.phase} {...item}
        image={lantern} clock={ambience} motionEnabled={moving} />)}
      {fox !== null && <CharacterGroundShadow rect={composition.fox} character="name-fox" />}
      <Group origin={vec(composition.fox.x + composition.fox.width * 0.5, composition.baseline)} transform={nod}>
        <NameFox rect={composition.fox} idle={fox} closed={foxBlink}
          breath={breath} blink={blink} greeting={arrival.greeting} greetingImage={foxGreeting}
          curiousImage={foxCurious} curiosityClock={curiosity}
          idleClock={invitation} motionEnabled={moving} />
      </Group>
      <SceneFireflies layout={fireflies} foreground clock={ambience} motionEnabled={moving} />
    </SceneCanvas>
  </View>
  {submitting && motionEnabled && submissionAnchor && <View pointerEvents="none" accessible={false}
    accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
    style={[StyleSheet.absoluteFill, { zIndex: 1 }]}>
    <SceneCanvas style={StyleSheet.absoluteFill}>
      <NameSubmissionStars progress={submission} anchor={submissionAnchor} />
    </SceneCanvas>
  </View>}</>;
}
