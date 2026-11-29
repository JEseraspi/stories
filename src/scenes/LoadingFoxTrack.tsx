import { StyleSheet, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { LoadingFox } from './LoadingFox';
import {
  loadingFoxGrassGrowth, loadingFoxTrackGround, loadingFoxTrackHeight,
  loadingFoxTrackLayout, loadingFoxTrackPose, loadingFoxTrackTufts,
} from './loadingFoxTrackMath';

const grassInk = '#9eae7a';
const grassPath = 'M10 34 C11 22 7 12 3 8 C10 10 15 23 13 34Z '
  + 'M12 34 C9 20 12 9 16 1 C15 14 15 23 14 34Z '
  + 'M13 34 C14 24 19 15 23 13 C19 21 17 28 16 34Z '
  + 'M9 34 C7 28 3 24 0 22 C6 23 10 27 11 34Z '
  + 'M15 34 C17 29 20 27 24 25 C21 29 20 32 19 34Z';

function GrassTuft({ progress, position, width, runnerSize, motionEnabled, index }: {
  progress: SharedValue<number>; position: number; width: number;
  runnerSize: number; motionEnabled: boolean; index: number;
}) {
  const heightScale = [0.64, 0.87, 0.73, 1, 0.78][index % 5]!;
  const growth = useAnimatedStyle(() => {
    const scale = loadingFoxGrassGrowth(progress.value, position, width, runnerSize, motionEnabled);
    return { opacity: scale * 0.85, transform: [{ scaleY: scale * heightScale }] };
  });
  return <Animated.View style={[styles.tuft, { left: position - 12 }, growth]}>
    <Svg width={24} height={34} viewBox="0 0 24 34">
      <Path fill={grassInk} d={grassPath} />
    </Svg>
  </Animated.View>;
}

/** Decorative presentation only; the caller owns the elapsed progress clock. */
export function LoadingFoxTrack({ width, progress, motionEnabled }: {
  width: number; progress: SharedValue<number>; motionEnabled: boolean;
}) {
  const layout = loadingFoxTrackLayout(width);
  const runner = useAnimatedStyle(() => ({
    transform: [{ translateX: loadingFoxTrackPose(progress.value,
      layout.width, layout.runnerSize, motionEnabled).x }],
  }));
  return <View testID="loading-fox-track" pointerEvents="none" accessible={false}
    accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
    style={[styles.track, { width: layout.width }]}>
    <View style={styles.ground} />
    {Array.from({ length: loadingFoxTrackTufts }, (_, index) => {
      const position = 8 + Math.max(0, layout.width - 16) * index / (loadingFoxTrackTufts - 1);
      return <GrassTuft key={index} index={index} progress={progress} position={position}
        width={layout.width} runnerSize={layout.runnerSize} motionEnabled={motionEnabled} />;
    })}
    <Animated.View style={[styles.runner, { top: layout.runnerTop,
      width: layout.runnerSize, height: layout.runnerSize * 210 / 320 }, runner]}>
      <View style={styles.facingLeft}>
        <LoadingFox size={layout.runnerSize} motionEnabled={motionEnabled} />
      </View>
    </Animated.View>
  </View>;
}

const styles = StyleSheet.create({
  track: { height: loadingFoxTrackHeight, overflow: 'hidden' },
  ground: { position: 'absolute', left: 0, right: 0, top: loadingFoxTrackGround,
    height: 1, backgroundColor: '#f8e19e36' },
  tuft: { position: 'absolute', top: loadingFoxTrackGround - 34,
    width: 24, height: 34, transformOrigin: [12, 34, 0] },
  runner: { position: 'absolute', left: 0 },
  facingLeft: { transform: [{ scaleX: -1 }] },
});
