import { useId, useState } from 'react';
import { Image, type ImageRequireSource, StyleSheet, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';

import { storyMapFox, storyMapFoxIdleFrames } from '@/content/storyMapAssets';
import { getStoryLibraryFoxGeometry, storyLibraryFoxFrameAt } from '@/layout/storyLibraryFoxPresentation';

import { motion } from './motion';
import { useAmbientCycle } from './useAmbientCycle';

export type StoryLibraryFoxBounds = { x: number; y: number; width: number; height: number };

function IdleFrame({ source, index, phase, moving, firstReady, failed, onLoad, onError }: {
  source: ImageRequireSource; index: number; phase: SharedValue<number>;
  moving: boolean; firstReady: boolean; failed: boolean;
  onLoad: () => void; onError: () => void;
}) {
  const frameStyle = useAnimatedStyle(() => ({
    opacity: firstReady && !failed && storyLibraryFoxFrameAt(phase.value, moving) === index ? 1 : 0,
  }));
  return <Animated.Image testID={`story-library-fox-frame-${index}`} source={source}
    accessible={false} resizeMode="stretch" onLoad={onLoad} onError={onError}
    style={[StyleSheet.absoluteFill, frameStyle]} />;
}

/** Registered, authored idle sprites keep the paws still while the head and tail move. */
export function StoryLibraryFox({ bounds, motionEnabled }: {
  bounds: StoryLibraryFoxBounds; motionEnabled: boolean;
}) {
  const [loaded, setLoaded] = useState(0);
  const [failed, setFailed] = useState(0);
  const validPosition = Number.isFinite(bounds.x) && Number.isFinite(bounds.y);
  const geometry = getStoryLibraryFoxGeometry(bounds.width, bounds.height);
  const fallbackGeometry = getStoryLibraryFoxGeometry(bounds.width, bounds.height, 'fallback');
  const firstReady = (loaded & 1) !== 0 && (failed & 1) === 0;
  const allReady = loaded === (1 << storyMapFoxIdleFrames.length) - 1 && failed === 0;
  const moving = motionEnabled && validPosition && geometry !== null && allReady;
  const phase = useAmbientCycle(moving, motion.libraryFoxIdle, 'loop');
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  if (!validPosition || !geometry || !fallbackGeometry) return null;
  const { shadow } = geometry;

  return <View testID="story-library-background-fox" pointerEvents="none" accessible={false}
    accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
    style={{ position: 'absolute', left: bounds.x, top: bounds.y, width: bounds.width, height: bounds.height,
      overflow: 'hidden' }}>
    <Svg testID="story-library-fox-ground-shadow" width={bounds.width} height={bounds.height}
      style={StyleSheet.absoluteFill} accessible={false} focusable={false} aria-hidden>
      <Defs>
        <RadialGradient id={`fox-shadow-${id}`} cx="50%" cy="50%" rx="50%" ry="50%">
          <Stop offset="0%" stopColor="#180c08" stopOpacity={0.7} />
          <Stop offset="55%" stopColor="#180c08" stopOpacity={0.4} />
          <Stop offset="100%" stopColor="#180c08" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Ellipse cx={shadow.cx} cy={shadow.cy} rx={shadow.rx} ry={shadow.ry} fill={`url(#fox-shadow-${id})`} />
      <Ellipse cx={shadow.contactCx} cy={shadow.cy - 0.7} rx={shadow.contactRx}
        ry={shadow.ry * 0.42} fill="#130905" opacity={0.6} />
    </Svg>
    <View testID="story-library-fox" accessible={false} style={StyleSheet.absoluteFill}>
      {!firstReady && <Image testID="story-library-fox-fallback" source={storyMapFox}
        accessible={false} resizeMode="stretch" style={{ position: 'absolute',
          left: fallbackGeometry.left, top: fallbackGeometry.top, width: fallbackGeometry.width,
          height: fallbackGeometry.height, transform: [{ scaleX: -1 }] }} />}
      <View testID="story-library-fox-sprites" style={{ position: 'absolute', left: geometry.left,
        top: geometry.top, width: geometry.width, height: geometry.height, transform: [{ scaleX: -1 }] }}>
        {storyMapFoxIdleFrames.map((source, index) => <IdleFrame key={index} source={source} index={index}
          phase={phase} moving={moving} firstReady={firstReady} failed={(failed & (1 << index)) !== 0}
          onLoad={() => setLoaded(current => current | (1 << index))}
          onError={() => setFailed(current => current | (1 << index))} />)}
      </View>
    </View>
  </View>;
}
