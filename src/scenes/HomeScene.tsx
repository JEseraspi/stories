import {
  Group, Image, LinearGradient, Rect, useImage, vec,
} from '@shopify/react-native-skia';
import { StyleSheet, View } from 'react-native';
import { useEffect } from 'react';

import { homeAssets } from '@/content/homeAssets';
import { getHomeComposition, getValleyTransform, type SceneRect } from '@/layout/homeComposition';

import { CharacterGroundShadow } from './CharacterGroundShadow';
import { HomeCharacter } from './HomeCharacter';
import { HomeEnvironment } from './HomeAmbientLayers';
import { HomeFireflies } from './HomeFireflies';
import { getHomeFireflyLayout } from './homeFireflyLayout';
import { HomeShootingStars } from './HomeShootingStars';
import { HomeSceneFallback } from './HomeNameFallback';
import { motion } from './motion';
import { SceneCanvas } from './SceneCanvas';
import { useAmbientCycle } from './useAmbientCycle';
import { useStaticCanvasRefresh } from './useStaticCanvasRefresh';
import { useHomeGreeting } from './useHomeGreeting';

type Props = {
  width: number;
  height: number;
  bottomInset: number;
  motionEnabled: boolean;
  protectedAreas?: readonly SceneRect[];
};

/** Landscape plate shares the same transform as its scenery effects. */
function ValleyPlate({ width, height, onReady }: {
  width: number; height: number; onReady: () => void;
}) {
  const image = useImage(homeAssets['home.valley.wide.motion']);
  useEffect(() => { if (image !== null) onReady(); }, [image, onReady]);
  return <Image image={image} x={0} y={0} width={width} height={height} fit="fill" />;
}

/** Composition ID home.moonlit-valley. All controls live outside this canvas. */
export function HomeScene({ width, height, bottomInset, motionEnabled, protectedAreas }: Props) {
  const foxImage = useImage(homeAssets['home.fox.idle']);
  const owlImage = useImage(homeAssets['home.owl.idle']);
  const foxBlink = useImage(homeAssets['home.fox.blink']);
  const owlBlink = useImage(homeAssets['home.owl.blink']);
  const foxGreeting = useImage(homeAssets['home.fox.greeting']);
  const foxCurious = useImage(homeAssets['home.fox.curiosity']);
  const owlCurious = useImage(homeAssets['home.owl.curiosity']);
  const cloudImage = useImage(homeAssets['home.cloud']);
  const lanternImage = useImage(homeAssets['home.star-lantern']);
  const { canvasRef, refresh } = useStaticCanvasRefresh(motionEnabled,
    JSON.stringify([width, height, protectedAreas]));
  useEffect(() => { refresh(); }, [refresh, foxImage, owlImage, foxBlink, owlBlink, foxGreeting,
    foxCurious, owlCurious, cloudImage, lanternImage]);
  const foxClock = useAmbientCycle(motionEnabled, motion.foxBreath);
  const owlClock = useAmbientCycle(motionEnabled, motion.owlBreath);
  const accentsClock = useAmbientCycle(motionEnabled, motion.fireflies, 'loop');
  const sceneryClock = useAmbientCycle(motionEnabled, motion.scenery, 'loop');
  const waterClock = useAmbientCycle(motionEnabled, motion.water, 'loop');
  const shootingStarClock = useAmbientCycle(motionEnabled, motion.shootingStars, 'loop');
  const foxBlinkClock = useAmbientCycle(motionEnabled && foxBlink !== null, motion.foxBlink, 'loop');
  const owlBlinkClock = useAmbientCycle(motionEnabled && owlBlink !== null, motion.owlBlink, 'loop');
  const foxCuriosityClock = useAmbientCycle(motionEnabled && foxCurious !== null, motion.characterCuriosity, 'loop');
  const owlCuriosityClock = useAmbientCycle(motionEnabled && owlCurious !== null, motion.characterCuriosity, 'loop');
  const greeting = useHomeGreeting(motionEnabled, foxImage !== null && foxGreeting !== null);
  const composition = getHomeComposition(width, height, bottomInset);
  const cover = getValleyTransform(width, height);
  const { fox, owl } = composition;
  const fireflies = getHomeFireflyLayout(width, height, protectedAreas, bottomInset);

  return (
    <View pointerEvents="none" accessible={false} accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>
      <SceneCanvas ref={canvasRef} style={StyleSheet.absoluteFill}
        fallback={<HomeSceneFallback width={width} height={height} bottomInset={bottomInset}
          motionEnabled={motionEnabled} />}>
        <Rect x={0} y={0} width={width} height={height} color="#09172d" />
        <Group transform={[{ translateX: cover.x }, { translateY: cover.y }, { scale: cover.scale }]}>
          <ValleyPlate width={cover.artWidth} height={cover.artHeight} onReady={refresh} />
          <HomeEnvironment sceneryClock={sceneryClock} waterClock={waterClock} accentsClock={accentsClock}
            cloud={cloudImage} lantern={lanternImage} motionEnabled={motionEnabled}
            visibleLeft={-cover.x / cover.scale} visibleRight={(width - cover.x) / cover.scale} />
        </Group>
        <Rect x={0} y={0} width={width} height={height}>
          <LinearGradient start={vec(0, 0)} end={vec(0, height)}
            colors={['#06112733', '#061127bb', '#06112720', '#06112700']}
            positions={[0, 0.25, 0.6, 1]} />
        </Rect>
        {motionEnabled && <HomeShootingStars width={width} height={height} clock={shootingStarClock} />}
        <HomeFireflies layout={fireflies} clock={accentsClock} motionEnabled={motionEnabled} />
        {foxImage !== null && <CharacterGroundShadow rect={fox} character="fox" />}
        {owlImage !== null && <CharacterGroundShadow rect={owl} character="owl" />}
        <HomeCharacter character="fox" rect={fox} idle={foxImage} closed={foxBlink}
          breath={foxClock} blink={foxBlinkClock} greeting={greeting} greetingImage={foxGreeting}
          curiousImage={foxCurious} curiosityClock={foxCuriosityClock} motionEnabled={motionEnabled} />
        <HomeCharacter character="owl" rect={owl} idle={owlImage} closed={owlBlink}
          breath={owlClock} blink={owlBlinkClock} curiousImage={owlCurious}
          curiosityClock={owlCuriosityClock} motionEnabled={motionEnabled} />
        <HomeFireflies layout={fireflies} foreground clock={accentsClock} motionEnabled={motionEnabled} />
      </SceneCanvas>
    </View>
  );
}
