import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Platform, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

const plates = {
  'daisy-garden': require('@/assets/art/ink/daisy-garden.jpg'),
  'evening-path': require('@/assets/art/ink/evening-path.jpg'),
  'goodnight-promise': require('@/assets/art/ink/goodnight-promise.jpg'),
  ending: require('@/assets/art/ink/ending.jpg'),
  opening: require('@/assets/art/ink/opening.jpg'),
  home: require('@/assets/art/ink/home.jpg'),
  settings: require('@/assets/art/ink/garden-settings.jpg'),
  dewdrop: require('@/assets/art/ink/dewdrop.jpg'),
} as const;

export const storyPlates: Readonly<Record<string, keyof typeof plates>> = {
  'daisy-garden': 'daisy-garden', dewdrop: 'dewdrop',
  'evening-path': 'evening-path', 'goodnight-promise': 'goodnight-promise',
};

const animateNatively = Platform.OS !== 'web';
const dewdropArt = { width: 1440, height: 810, glintX: 740, glintY: 480 };

type Props = {
  scene: keyof typeof plates;
  /** Caller gates motion on route activity, Gentle motion, and OS Reduce Motion. */
  motionEnabled?: boolean;
  /** True only after a choice has been committed by the story flow. */
  feedback?: boolean;
  dewdropCue?: boolean;
};

/** Decorative bundled plates never take focus or intercept the native UI. */
export function InkPlate({ scene, motionEnabled = false, feedback = false, dewdropCue = false }: Props) {
  const [loaded, setLoaded] = useState(false);
  const [bounds, setBounds] = useState<{ width: number; height: number } | null>(null);
  const revealPlayed = useRef(false);
  const previousFeedback = useRef(feedback);
  const [paperOpacity] = useState(() => new Animated.Value(1));
  const [glint] = useState(() => new Animated.Value(1));
  const responding = scene === 'dewdrop' && feedback;
  const coverScale = bounds ? Math.max(bounds.width / dewdropArt.width, bounds.height / dewdropArt.height) : 0;
  const cue = bounds && dewdropCue && scene === 'dewdrop' ? {
    left: bounds.width / 2 + (800 - dewdropArt.width / 2) * coverScale - 21,
    top: bounds.height / 2 + (435 - dewdropArt.height / 2) * coverScale - 31,
  } : null;
  const anchor = bounds && coverScale > 0 ? {
    left: bounds.width / 2 + (dewdropArt.glintX - dewdropArt.width / 2) * coverScale - 13,
    top: bounds.height / 2 + (dewdropArt.glintY - dewdropArt.height / 2) * coverScale - 12,
  } : styles.approximateAnchor;

  useEffect(() => {
    if (!loaded || !motionEnabled || revealPlayed.current) return;
    revealPlayed.current = true;
    paperOpacity.setValue(0.84);
    const reveal = Animated.timing(paperOpacity, {
      toValue: 1, duration: 360, easing: Easing.out(Easing.cubic), useNativeDriver: animateNatively,
    });
    reveal.start();
    return () => {
      reveal.stop();
      paperOpacity.setValue(1);
    };
  }, [loaded, motionEnabled, paperOpacity]);

  useEffect(() => {
    const justConfirmed = responding && !previousFeedback.current;
    previousFeedback.current = responding;
    if (!justConfirmed || !motionEnabled) return;

    glint.setValue(0);
    const response = Animated.sequence([
      Animated.timing(glint, {
        toValue: 1.45, duration: 220, easing: Easing.out(Easing.quad), useNativeDriver: animateNatively,
      }),
      Animated.timing(glint, {
        toValue: 1, duration: 280, easing: Easing.out(Easing.cubic), useNativeDriver: animateNatively,
      }),
    ]);
    response.start();
    return () => {
      response.stop();
      glint.setValue(1);
    };
  }, [glint, motionEnabled, responding]);

  return (
    <View testID={`ink-plate-${scene}`} pointerEvents="none" accessible={false}
      accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}
      onLayout={scene === 'dewdrop' ? ({ nativeEvent: { layout: { width, height } } }) => {
        setBounds(previous => previous?.width === width && previous.height === height ? previous : { width, height });
      } : undefined}>
      <Animated.View testID="ink-paper-reveal" style={[StyleSheet.absoluteFill, { opacity: paperOpacity }]}>
        <Image source={plates[scene]} resizeMode="cover" accessible={false} fadeDuration={0}
          testID="ink-plate-image" onLoad={() => setLoaded(true)} style={styles.image} />
      </Animated.View>
      {cue && <View style={[styles.glintAnchor, cue]}>
        <Svg width={42} height={28} viewBox="0 0 42 28" accessible={false}>
          <Path d="M8 22 3 16M20 15 19 5M32 19 38 11" stroke="#fff3d6" strokeWidth={3}
            strokeLinecap="round" />
        </Svg>
      </View>}
      {responding && <View testID="ink-dewdrop-anchor" style={[styles.glintAnchor, anchor]}>
        <Animated.View testID="ink-dewdrop-feedback" style={{ transform: [{ scale: glint }] }}>
          <Svg width={35} height={30} viewBox="0 0 35 30" accessible={false}>
            <Path d="M13 2 15 10 23 12 15 14 13 22 11 14 3 12 11 10Z M28 15 29.5 20.5 34 22 29.5 23.5 28 29 26.5 23.5 21 22 26.5 20.5Z"
              fill="#fff0be" stroke="#65537d" strokeWidth={1.25} strokeLinejoin="round" />
          </Svg>
        </Animated.View>
      </View>}
    </View>
  );
}

const styles = StyleSheet.create({
  image: { width: '100%', height: '100%' },
  glintAnchor: { position: 'absolute' },
  approximateAnchor: { left: '51.39%', top: '59.26%', marginTop: -12, marginLeft: -13 },
});
