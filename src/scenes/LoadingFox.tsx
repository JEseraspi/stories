import { StyleSheet, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { loadingFoxArtwork, loadingFoxInk } from './loadingFoxArtwork';
import { loadingFoxDesign, loadingFoxDuration, type LoadingFoxLeg, loadingFoxPose } from './loadingFoxMotion';
import { useAmbientCycle } from './useAmbientCycle';

type LegProps = {
  clock: SharedValue<number>;
  enabled: boolean;
  leg: LoadingFoxLeg;
  x: number;
  y: number;
  hind?: boolean;
};

/** Short plush thighs and round paws stay connected through their two joints. */
function Leg({ clock, enabled, leg, x, y, hind = false }: LegProps) {
  const thigh = useAnimatedStyle(() => ({
    transform: [{ rotate: `${loadingFoxPose(clock.value, enabled)[leg].upper}deg` }],
  }));
  const shin = useAnimatedStyle(() => ({
    transform: [{ rotate: `${loadingFoxPose(clock.value, enabled)[leg].lower}deg` }],
  }));

  return (
    <Animated.View style={[styles.thigh, { left: x, top: y }, thigh]}>
      <Svg width={34} height={34} viewBox="0 0 34 34">
        <Path fill={loadingFoxInk} d={hind ? loadingFoxArtwork.hindThigh : loadingFoxArtwork.frontThigh} />
      </Svg>
      <Animated.View style={[styles.shin, { left: hind ? 8 : 4 }, shin]}>
        <Svg width={30} height={28} viewBox="0 0 30 28">
          <Path fill={loadingFoxInk} d={loadingFoxArtwork.paw} />
        </Svg>
      </Animated.View>
    </Animated.View>
  );
}

/** Home's big-eared baby fox, rendered as one warm-yellow running silhouette. */
export function LoadingFox({ motionEnabled, size = 300 }: { motionEnabled: boolean; size?: number }) {
  const clock = useAmbientCycle(motionEnabled, loadingFoxDuration, 'loop');
  const body = useAnimatedStyle(() => {
    const pose = loadingFoxPose(clock.value, motionEnabled);
    return { transform: [{ translateY: pose.y }, { rotate: `${pose.rotation}deg` }] };
  });
  const head = useAnimatedStyle(() => ({
    transform: [{ rotate: `${loadingFoxPose(clock.value, motionEnabled).head}deg` }],
  }));
  const tail = useAnimatedStyle(() => ({
    transform: [{ rotate: `${loadingFoxPose(clock.value, motionEnabled).tail}deg` }],
  }));
  const shadow = useAnimatedStyle(() => {
    const pose = loadingFoxPose(clock.value, motionEnabled);
    return { opacity: 0.1 * pose.shadow, transform: [{ scaleX: pose.shadow }] };
  });

  return (
    <View testID="loading-fox" accessible={false} accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants" pointerEvents="none"
      style={{ width: size, height: size * loadingFoxDesign.height / loadingFoxDesign.width }}>
      <View style={[styles.design, { transform: [{ scale: size / loadingFoxDesign.width }] }]}>
        <Animated.View style={[styles.shadow, shadow]} />
        <Animated.View style={[styles.body, body]}>
          <Leg clock={clock} enabled={motionEnabled} leg="farHind" x={142} y={137} hind />
          <Leg clock={clock} enabled={motionEnabled} leg="farFront" x={199} y={137} />
          <Animated.View style={[styles.tail, tail]}>
            <Svg width={130} height={90} viewBox="0 0 130 90">
              <Path fill={loadingFoxInk} d={loadingFoxArtwork.tail} />
            </Svg>
          </Animated.View>
          <Svg style={styles.outline} width={320} height={210} viewBox="0 0 320 210">
            <Path fill={loadingFoxInk} d={loadingFoxArtwork.torso} />
          </Svg>
          <Animated.View style={[styles.head, head]}>
            <Svg width={320} height={210} viewBox="0 0 320 210">
              <Path fill={loadingFoxInk} d={loadingFoxArtwork.head} />
            </Svg>
          </Animated.View>
          <Leg clock={clock} enabled={motionEnabled} leg="nearHind" x={128} y={139} hind />
          <Leg clock={clock} enabled={motionEnabled} leg="nearFront" x={212} y={139} />
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  design: { width: 320, height: 210, transformOrigin: [0, 0, 0] },
  body: { position: 'absolute', left: 0, top: 0, width: 320, height: 210, transformOrigin: [178, 141, 0] },
  outline: { position: 'absolute', left: 0, top: 0 },
  head: { position: 'absolute', left: 0, top: 0, width: 320, height: 210, transformOrigin: [222, 128, 0] },
  tail: { position: 'absolute', left: 22, top: 83, width: 130, height: 90, transformOrigin: [115, 53, 0] },
  thigh: { position: 'absolute', width: 34, height: 34, transformOrigin: [12, 7, 0] },
  shin: { position: 'absolute', top: 21, width: 30, height: 28, transformOrigin: [9, 4, 0] },
  shadow: { position: 'absolute', left: 113, top: 185, width: 139, height: 5,
    borderRadius: 70, backgroundColor: loadingFoxInk },
});
