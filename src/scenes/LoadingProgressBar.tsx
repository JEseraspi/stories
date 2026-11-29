import { memo, useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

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
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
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
        <Animated.View testID="loading-progress-fill" style={[styles.fill, fill]}>
          <Svg width="100%" height="100%" viewBox="0 0 100 16" preserveAspectRatio="none">
            <Defs>
              <LinearGradient id={`${id}gold`} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#fff5bf" />
                <Stop offset="0.45" stopColor="#ffcf62" />
                <Stop offset="1" stopColor="#dc8b24" />
              </LinearGradient>
              <LinearGradient id={`${id}tail`} x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor="#f1ab3c" stopOpacity={bounded || !motionEnabled ? 1 : 0} />
                <Stop offset="1" stopColor="#fff1a8" />
              </LinearGradient>
            </Defs>
            <Rect width="100" height="16" fill={`url(#${id}gold)`} />
            <Rect width="100" height="16" fill={`url(#${id}tail)`} opacity={0.45} />
            <Path d="M0 2 H100" stroke="#fff5cb" strokeOpacity={0.8} />
          </Svg>
        </Animated.View>
      </View>
    </View>
    <Animated.View testID="loading-progress-star" style={[styles.star, star]}>
      <Svg width={42} height={42} viewBox="0 0 42 42">
        <Defs>
          <RadialGradient id={`${id}halo`}>
            <Stop offset="0" stopColor="#ffdc72" stopOpacity={0.9} />
            <Stop offset="1" stopColor="#ffa333" stopOpacity={0} />
          </RadialGradient>
          <LinearGradient id={`${id}star`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#fffef0" />
            <Stop offset="1" stopColor="#ffda66" />
          </LinearGradient>
        </Defs>
        <Rect width={42} height={42} fill={`url(#${id}halo)`} />
        <Path d="M21 8 L24.8 16.2 L34 17.4 L27.2 23.7 L28.8 33 L21 28.5 L13.2 33 L14.8 23.7 L8 17.4 L17.2 16.2 Z"
          fill={`url(#${id}star)`} stroke="#ffbd42" strokeWidth={1.4} strokeLinejoin="round" />
        <Path d="M21 12 L23.8 18.2 L30.7 19.1 L25.6 23.7 L26.7 30.2 L21 27 L15.3 30.2 L16.4 23.7 L11.3 19.1 L18.2 18.2 Z"
          fill="none" stroke="#fffce3" strokeWidth={0.9} />
      </Svg>
    </Animated.View>
  </View>;
});

const styles = StyleSheet.create({
  root: { height: 44, justifyContent: 'center' },
  track: { height: 20, borderRadius: 12, borderWidth: 1.5, borderColor: '#f9ce79',
    backgroundColor: '#101c30', boxShadow: '0 0 10px 1px #f7ad3d66, inset 0 0 4px #eab05a44' },
  clip: { position: 'absolute', top: 1, bottom: 1, left: 1, right: 1,
    borderRadius: 10, overflow: 'hidden' },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: 9, overflow: 'hidden' },
  star: { position: 'absolute', left: -19, top: 1, width: 42, height: 42 },
});
