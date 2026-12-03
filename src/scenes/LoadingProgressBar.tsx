import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

type Props = {
  width: number;
  progress: SharedValue<number>;
  motionEnabled: boolean;
  duration?: number | undefined;
};

/** A UI-thread gold trail; its clock never resolves loading or navigation. */
export const LoadingProgressBar = memo(function LoadingProgressBar({
  width, progress, motionEnabled, duration,
}: Props) {

  const innerWidth = Math.max(0, width - 4);
  const bounded = duration !== undefined;
  const fill = useAnimatedStyle(() => {
    const position = Math.max(0, Math.min(1, progress.value));
    if (!motionEnabled) return { width: innerWidth * 0.56, transform: [{ translateX: 0 }] };
    return bounded
      ? { width: innerWidth * position, transform: [{ translateX: 0 }] }
      : { width: innerWidth * 0.55,
        transform: [{ translateX: -innerWidth * 0.55 - 12 + (innerWidth * 1.55 + 24) * position }] };
  });
  const star = useAnimatedStyle(() => {
    const position = Math.max(0, Math.min(1, progress.value));
    const head = !motionEnabled ? innerWidth * 0.56
      : bounded ? innerWidth * position : -12 + (innerWidth * 1.55 + 24) * position;
    return {
      opacity: !motionEnabled || bounded ? 1 : Math.max(0, Math.min(1, position * 8, (1 - position) * 8)),
      transform: [{ translateX: Math.max(0, Math.min(innerWidth, head)) }],
    };
  });

  return <View testID="loading-progress-bar" style={[styles.root, { width }]}>
    <View style={styles.track}>
      <View style={styles.clip}>
        <Animated.View testID="loading-progress-fill" style={[styles.fill, fill]} />
      </View>
    </View>
    <Animated.View testID="loading-progress-star" style={[styles.star, star]}>
      <Svg width={42} height={42} viewBox="0 0 42 42">
        <Path d="M21 9L24 17L32 20L24 24L21 32L18 24L10 20L18 17Z"
          fill="#f6dd9a" stroke="#4e456f" strokeWidth={1.6} />
      </Svg>
    </Animated.View>
  </View>;
});

const styles = StyleSheet.create({
  root: { height: 44, justifyContent: 'center' },
  track: { height: 10, borderRadius: 6, borderWidth: 1, borderColor: '#76668e', backgroundColor: '#ece3ef' },
  clip: { position: 'absolute', top: 1, bottom: 1, left: 1, right: 1,
    borderRadius: 10, overflow: 'hidden' },
  fill: { backgroundColor: '#4e456f', position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: 9, overflow: 'hidden' },
  star: { position: 'absolute', left: -19, top: 1, width: 42, height: 42 },
});
