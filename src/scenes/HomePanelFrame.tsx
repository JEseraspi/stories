import { Circle, Group, LinearGradient, Path, RadialGradient, vec } from '@shopify/react-native-skia';
import { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';
import Svg, { Defs, G, LinearGradient as SvgGradient, Path as SvgPath, Stop } from 'react-native-svg';

import { periodicOffset } from './homeMotionMath';
import { getHomePanelFrameLayout, getPanelFrameSweep, getPanelLeafRotation, panelFrameGeometry } from './homePanelFrameLayout';
import { motion } from './motion';
import { useAmbientCycle } from './useAmbientCycle';
import { SceneCanvas } from './SceneCanvas';

const vine = 'M12 106 C20 92 8 81 13 67 L13 55 C13 43 28 34 30 24 C34 13 42 13 56 13 C70 8 85 20 106 12';
const leaf = 'M0 0 C-5 -1 -8 -9 -5 -15 C1 -14 3 -6 0 0 Z';
const moon = 'M5 -9 C-2 -6 -3 3 4 8 C-6 9 -12 1 -8 -6 C-5 -10 0 -11 5 -9 Z';

function StaticPanelFrame({ layout }: { layout: NonNullable<ReturnType<typeof getHomePanelFrameLayout>> }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  return <Svg testID="home-panel-fallback" width={layout.width} height={layout.height}
    style={StyleSheet.absoluteFill} focusable={false} aria-hidden>
    <Defs><SvgGradient id={`panel-metal-${id}`} x1="0%" y1="0%" x2="100%" y2="100%">
      <Stop offset="0%" stopColor="#fff0b5" /><Stop offset="48%" stopColor="#ba8d4d" />
      <Stop offset="100%" stopColor="#e8c780" />
    </SvgGradient></Defs>
    {layout.edgePath && <>
      <SvgPath d={layout.edgePath} fill={`url(#panel-metal-${id})`} stroke="#ffe3a1" strokeWidth={1} />
      <SvgPath d={layout.innerPath!} fill="#08162be0" stroke="#ffe4a8" strokeWidth={1.1} />
    </>}
    {layout.corners.map((corner, index) => <G key={index}
      transform={`translate(${corner.x} ${corner.y}) scale(${corner.scaleX} ${corner.scaleY})`}>
      <SvgPath d={vine} fill="none" stroke="#c7ad68" strokeWidth={1.3} strokeLinecap="round" />
      {[52, 70, 88].map((position, leafIndex) => <G key={position}>
        <SvgPath d={leaf} fill="#9aab6c" stroke="#e9c77c" strokeWidth={0.7}
          transform={`translate(13 ${position}) scale(${leafIndex % 2 === 0 ? -1 : 1} 1)`} />
        <SvgPath d={leaf} fill="#9aab6c" stroke="#e9c77c" strokeWidth={0.7}
          transform={`translate(${position} 13) rotate(90) scale(${leafIndex % 2 !== 0 ? -1 : 1} 1)`} />
      </G>)}
    </G>)}
    <SvgPath d={moon} fill="#e5c67f"
      transform={`translate(${layout.width / 2} ${layout.moonY}) scale(${Math.max(0.7, layout.cornerScale)})`} />
  </Svg>;
}

function Leaf({ x, y, rotate, flip = false, clock, phase, motionEnabled }: {
  x: number; y: number; rotate: number; flip?: boolean;
  clock: SharedValue<number>; phase: number; motionEnabled: boolean;
}) {
  const transform = useDerivedValue(() => [
    { translateX: x }, { translateY: y },
    { rotate: rotate + getPanelLeafRotation(clock.value, phase, motionEnabled) },
    { scaleX: flip ? -1 : 1 },
  ]);
  return <Group transform={transform}>
    <Path path={leaf}>
      <LinearGradient start={vec(-5, -15)} end={vec(1, 0)} colors={['#e9ca7b', '#697e50', '#173e43']} />
    </Path>
    <Path path={leaf} style="stroke" strokeWidth={0.75} color="#e9c77c" opacity={0.85} />
    <Path path="M0 -1 Q-3 -7 -5 -13" style="stroke" strokeWidth={0.55} color="#ffe4a1" opacity={0.75} />
  </Group>;
}

function Corner({ x, y, scaleX, scaleY, clock, phase, motionEnabled }: {
  x: number; y: number; scaleX: number; scaleY: number;
  clock: SharedValue<number>; phase: number; motionEnabled: boolean;
}) {
  return <Group transform={[{ translateX: x }, { translateY: y }, { scaleX }, { scaleY }]}>
    <Path path={vine} style="stroke" strokeWidth={3.5} strokeCap="round" color="#071d2c" opacity={0.9} />
    <Path path={vine} style="stroke" strokeWidth={1.3} strokeCap="round" color="#c7ad68" />
    {[52, 70, 88].map((position, index) => <Group key={position}>
      <Leaf x={13} y={position} rotate={0} flip={index % 2 === 0}
        clock={clock} phase={phase + index * 0.12} motionEnabled={motionEnabled} />
      <Leaf x={position} y={13} rotate={Math.PI / 2} flip={index % 2 !== 0}
        clock={clock} phase={phase + 0.23 + index * 0.12} motionEnabled={motionEnabled} />
    </Group>)}
    <Circle cx={32} cy={23} r={2.2} color="#ffe2a1" />
    <Circle cx={32} cy={23} r={4.2} style="stroke" strokeWidth={0.7} color="#b8a16e" />
  </Group>;
}

type Star = { x: number; y: number; radius: number; phase: number };
function EdgeStar({ star, clock, motionEnabled }: { star: Star; clock: SharedValue<number>; motionEnabled: boolean }) {
  const opacity = useDerivedValue(() => motionEnabled
    ? 0.3 + ((periodicOffset(clock.value * 2, star.phase) + 1) / 2) * 0.7 : 0.55);
  const halo = star.radius * panelFrameGeometry.starHaloMultiplier;
  return <Group opacity={opacity}>
    <Circle cx={star.x} cy={star.y} r={halo}>
      <RadialGradient c={vec(star.x, star.y)} r={halo} colors={['#ffdc8988', '#ffce6800']} />
    </Circle>
    <Path path={`M${star.x} ${star.y - star.radius * 1.6} Q${star.x + star.radius * 0.3} ${star.y - star.radius * 0.3} ${star.x + star.radius} ${star.y} Q${star.x + star.radius * 0.3} ${star.y + star.radius * 0.3} ${star.x} ${star.y + star.radius * 1.6} Q${star.x - star.radius * 0.3} ${star.y + star.radius * 0.3} ${star.x - star.radius} ${star.y} Q${star.x - star.radius * 0.3} ${star.y - star.radius * 0.3} ${star.x} ${star.y - star.radius * 1.6} Z`}
      color="#ffe6ae" />
  </Group>;
}

/** Native text and controls stay above this non-interactive measured decoration. */
export function HomePanelFrame({ width, height, motionEnabled }: {
  width: number; height: number; motionEnabled: boolean;
}) {
  const layout = getHomePanelFrameLayout(width, height);
  const clock = useAmbientCycle(motionEnabled && layout !== null, motion.panelFrame, 'loop');
  const sweep = useDerivedValue(() => getPanelFrameSweep(clock.value));
  const start = useDerivedValue(() => sweep.value.start);
  const end = useDerivedValue(() => sweep.value.end);
  const shine = useDerivedValue(() => sweep.value.opacity);
  if (!layout) return null;

  return <View pointerEvents="none" accessible={false} accessibilityElementsHidden
    importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>
    <SceneCanvas style={StyleSheet.absoluteFill} fallback={<StaticPanelFrame layout={layout} />}>
      {layout.edgePath && <Group>
        <Path path={`${layout.edgePath} ${layout.innerPath!}`} fillType="evenOdd">
          <LinearGradient start={vec(0, 0)} end={vec(width, height)}
            colors={['#fff0b5', '#ba8d4d', '#efd59a', '#95713c', '#e8c780']} />
        </Path>
        <Path path={layout.innerPath!}>
          <LinearGradient start={vec(0, 0)} end={vec(0, height)} colors={['#0b1d35d9', '#08162bd6', '#0a1c2ed1']} />
        </Path>
        <Path path={layout.edgePath} style="stroke" strokeWidth={1} color="#ffe3a1" opacity={0.9} />
        <Path path={layout.rimPath!} style="stroke" strokeWidth={0.8} color="#855b2b" opacity={0.7} />
        <Path path={layout.innerPath!} style="stroke" strokeWidth={1.1} color="#ffe4a8" opacity={0.85} />
        {motionEnabled && <Group opacity={shine}>
          <Path path={layout.edgePath} start={start} end={end} style="stroke" strokeWidth={7} color="#ffd885" opacity={0.16} />
          <Path path={layout.edgePath} start={start} end={end} style="stroke" strokeWidth={1.9} color="#fff1be" strokeCap="round" />
        </Group>}
      </Group>}
      {layout.corners.map((corner, index) => <Corner key={index} {...corner}
        clock={clock} phase={index * 0.17} motionEnabled={motionEnabled} />)}
      <Group transform={[{ translateX: width / 2 }, { translateY: layout.moonY }, { scale: Math.max(0.7, layout.cornerScale) }]}>
        <Path path={moon} color="#e5c67f" />
      </Group>
      {<Group transform={[{ translateX: width / 2 }, { translateY: layout.flourishY }]}>
        <Path path="M-15 0 Q-7 -5 0 0 Q7 5 15 0 M0 -5 L4 0 L0 5 L-4 0 Z" style="stroke" strokeWidth={0.8} color="#d5bb77" />
      </Group>}
      {layout.stars.map((star, index) => <EdgeStar key={index} star={star} clock={clock} motionEnabled={motionEnabled} />)}
    </SceneCanvas>
  </View>;
}
