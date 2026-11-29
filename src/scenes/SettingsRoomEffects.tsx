import { BlurMask, Circle, Group, Image, Mask, RadialGradient, Rect, useImage, vec } from '@shopify/react-native-skia';
import { useEffect } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { settingsOwlAssets } from '@/content/settingsOwlAssets';
import type { SceneRect } from '@/layout/homeComposition';

import { motion } from './motion';
import { SceneCanvas } from './SceneCanvas';
import { SceneFireflies } from './SceneFireflies';
import { SettingsOwl } from './SettingsOwl';
import { SettingsWindowSky } from './SettingsWindowSky';
import { getSettingsOwlPlacement, settingsOwlFrame, settingsOwlIsVisible } from './settingsOwlMath';
import {
  getSettingsRoomEffectsLayout, sampleSettingsLamp, settingsRoomSourceRect, type SettingsRoomTransform,
} from './settingsRoomEffectsMath';
import { getSettingsWindowSkyLayout } from './settingsWindowSkyMath';
import { useAmbientCycle } from './useAmbientCycle';
import { useStaticCanvasRefresh } from './useStaticCanvasRefresh';

export type SettingsRoomEffectsProps = {
  width: number; height: number; transform: SettingsRoomTransform;
  motionEnabled: boolean; protectedAreas?: readonly SceneRect[];
};

function StarLampLight({ lamp, clock, motionEnabled }: {
  lamp: { x: number; y: number; radius: number };
  clock: SharedValue<number>; motionEnabled: boolean;
}) {
  const opacity = useDerivedValue(() => sampleSettingsLamp(clock.value, motionEnabled,
    motion.fireflies / motion.halo));
  const center = vec(lamp.x, lamp.y);
  return <Group opacity={opacity}>
    {/* A broad amber bloom makes the breathing light visible around the
      * already-bright painted lamp; the smaller layers preserve its detail. */}
    <Circle cx={lamp.x} cy={lamp.y} r={lamp.radius}>
      <RadialGradient c={center} r={lamp.radius}
        colors={['#ffbc4878', '#ffb12f50', '#ffa31c18', '#ffa31c00']}
        positions={[0, 0.3, 0.68, 1]} />
    </Circle>
    <Group transform={[{ translateX: lamp.x }, { translateY: lamp.y + lamp.radius * 0.52 }, { scaleY: 0.14 }]}>
      <Circle cx={0} cy={0} r={lamp.radius * 0.58}>
        <RadialGradient c={vec(0, 0)} r={lamp.radius * 0.58}
          colors={['#ffcd69a0', '#ffb53c50', '#ffb53c00']} positions={[0, 0.36, 1]} />
      </Circle>
    </Group>
    <Circle cx={lamp.x} cy={lamp.y} r={lamp.radius * 0.6}>
      <RadialGradient c={center} r={lamp.radius * 0.6}
        colors={['#fff3c6bc', '#ffdd8a88', '#ffc65a28', '#ffc65a00']} positions={[0, 0.28, 0.66, 1]} />
    </Circle>
    <Circle cx={lamp.x} cy={lamp.y} r={lamp.radius * 0.26}>
      <RadialGradient c={center} r={lamp.radius * 0.26}
        colors={['#fffff4d4', '#fff4cba0', '#ffe18d00']} positions={[0, 0.4, 1]} />
    </Circle>
  </Group>;
}

/** Keep the original room beyond a small feathered owl restoration. All layers
 * use the same source-pixel cover transform supplied by the background owner. */
export function SettingsRoomEffects({ width, height, transform, motionEnabled,
  protectedAreas }: SettingsRoomEffectsProps) {
  const clean = useImage(settingsOwlAssets.clean);
  const idle = useImage(settingsOwlAssets.idle);
  const closed = useImage(settingsOwlAssets.blink);
  const curious = useImage(settingsOwlAssets.curious);
  const owl = getSettingsOwlPlacement();
  const layout = getSettingsRoomEffectsLayout({ width, height, transform,
    ...(protectedAreas ? { protectedAreas } : {}) });
  const sky = getSettingsWindowSkyLayout({ width, height, transform,
    ...(protectedAreas ? { protectedAreas } : {}) });
  const owlReady = clean !== null && idle !== null;
  const geometryValid = width > 0 && height > 0 && transform.scale > 0
    && [width, height, transform.x, transform.y, transform.scale].every(Number.isFinite);
  const owlVisible = geometryValid && settingsOwlIsVisible(owl.visibleBody,
    settingsRoomSourceRect({ x: 0, y: 0, width, height }, transform), layout.guards);
  const owlMoving = motionEnabled && owlReady && owlVisible;
  const effectsMoving = motionEnabled && (layout.lampVisible || layout.panes.some(pane => pane.flies.length > 0));
  const skyMoving = motionEnabled && (sky.stars.length > 0 || sky.tracks.length > 0);
  const moving = effectsMoving || owlMoving || skyMoving;
  const clock = useAmbientCycle(effectsMoving, motion.fireflies, 'loop');
  const revision = JSON.stringify([width, height, transform, protectedAreas,
    clean !== null, idle !== null, closed !== null, curious !== null]);
  const { canvasRef, refresh } = useStaticCanvasRefresh(moving, revision);
  useEffect(() => { refresh(); }, [refresh, clean, idle, closed, curious]);
  const protectedPath = layout.guards.map(area =>
    `M ${area.x} ${area.y} h ${area.width} v ${area.height} h ${-area.width} Z`).join(' ');

  return <View testID="settings-room-effects" pointerEvents="none" accessible={false}
    accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
    style={StyleSheet.absoluteFill}>
    <SceneCanvas ref={canvasRef} style={StyleSheet.absoluteFill}
      key={Platform.OS === 'web' && !moving ? `still:${revision}` : 'effects'}>
      <Group transform={[{ translateX: transform.x }, { translateY: transform.y }, { scale: transform.scale }]}>
        {owlReady && <>
          {/* The six-pixel native-control guard belongs to light/particles.
            * Applying it to restoration would leave a stripe of the old owl. */}
          <Group clip={{ x: owl.patch.x - 18, y: owl.patch.y - 18,
            width: owl.patch.width + 36, height: owl.patch.height + 36 }}>
            <Mask mode="alpha" mask={<Rect {...owl.patch} color="#fff">
              <BlurMask blur={6} style="normal" />
            </Rect>}>
              <Image image={clean} x={0} y={0} width={owl.width} height={owl.height} fit="fill" />
            </Mask>
          </Group>
          {/* Soft weight on the book, with a tighter contact shadow directly
            * below the claws. Both stay grounded while the torso breathes. */}
          <Group transform={[{ translateX: owl.feet.x + owl.bodyWidth * 0.12 },
            { translateY: owl.feet.y + 4 }, { scaleX: owl.bodyWidth * 0.34 }, { scaleY: owl.bodyWidth * 0.048 }]}>
            <Circle cx={0} cy={0} r={1}>
              <RadialGradient c={vec(0, 0)} r={1} colors={['#21121542', '#21121528', '#21121500']}
                positions={[0, 0.4, 1]} />
            </Circle>
          </Group>
          <Group transform={[{ translateX: owl.feet.x + owl.bodyWidth * 0.015 },
            { translateY: owl.feet.y + 3 }, { scaleX: owl.bodyWidth * 0.21 }, { scaleY: owl.bodyWidth * 0.017 }]}>
            <Circle cx={0} cy={0} r={1}>
              <RadialGradient c={vec(0, 0)} r={1} colors={['#24130978', '#24130938', '#24130900']}
                positions={[0, 0.36, 1]} />
            </Circle>
          </Group>
          <SettingsOwl idle={idle} closed={closed} curious={curious}
            rect={owl.rect} frame={settingsOwlFrame} motionEnabled={owlMoving} />
        </>}
        <Group {...(protectedPath ? { clip: protectedPath, invertClip: true } : {})}>
          <SettingsWindowSky layout={sky} motionEnabled={skyMoving} />
          {layout.lampVisible && <StarLampLight lamp={layout.lamp} clock={clock} motionEnabled={effectsMoving} />}
          {effectsMoving && layout.panes.map((pane, index) => <SceneFireflies key={index}
            layout={pane} clock={clock} motionEnabled />)}
        </Group>
      </Group>
    </SceneCanvas>
  </View>;
}
