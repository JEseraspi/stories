import { Canvas, Group, LinearGradient, Path, vec } from '@shopify/react-native-skia';
import { Platform, StyleSheet, View } from 'react-native';

/** A cream storybook ribbon behind measured live text, without an image/text bake. */
export function StoryMapPlaque({ width, height }: { width: number; height: number }) {
  if (width <= 0 || height <= 0) return null;
  const inset = 3;
  const shoulder = Math.min(17, width * 0.075);
  const tip = Math.min(13, height * 0.2);
  const top = inset;
  const bottom = height - inset - 3;
  const middle = (top + bottom) / 2;
  const left = inset;
  const right = width - inset;
  const plaque = `M ${left + shoulder + 6} ${top}
    L ${right - shoulder - 6} ${top}
    Q ${right - shoulder + 1} ${top} ${right - shoulder + 3} ${top + 7}
    L ${right - shoulder + 7} ${middle - tip}
    L ${right} ${middle}
    L ${right - shoulder + 7} ${middle + tip}
    L ${right - shoulder + 3} ${bottom - 7}
    Q ${right - shoulder + 1} ${bottom} ${right - shoulder - 6} ${bottom}
    L ${left + shoulder + 6} ${bottom}
    Q ${left + shoulder - 1} ${bottom} ${left + shoulder - 3} ${bottom - 7}
    L ${left + shoulder - 7} ${middle + tip}
    L ${left} ${middle}
    L ${left + shoulder - 7} ${middle - tip}
    L ${left + shoulder - 3} ${top + 7}
    Q ${left + shoulder - 1} ${top} ${left + shoulder + 6} ${top} Z`;

  return <View pointerEvents="none" accessible={false} accessibilityElementsHidden
    importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>
    <Canvas style={StyleSheet.absoluteFill}
      {...(Platform.OS === 'web' ? { __destroyWebGLContextAfterRender: true } : {})}>
      <Group transform={[{ translateY: 3 }]}>
        <Path path={plaque} color="#4a321a" opacity={0.5} />
      </Group>
      <Path path={plaque}>
        <LinearGradient start={vec(0, top)} end={vec(0, bottom)}
          colors={['#fff5d4', '#fff0cd', '#f4d79e']} positions={[0, 0.62, 1]} />
      </Path>
      <Path path={plaque} style="stroke" strokeJoin="round" strokeWidth={2.5} color="#bc8d43" />
      <Path path={plaque} style="stroke" strokeJoin="round" strokeWidth={0.8} color="#fff2be" />
      <Path path={`M ${left + shoulder + 7} ${top + 4} L ${right - shoulder - 7} ${top + 4}`}
        style="stroke" strokeWidth={0.8} strokeCap="round" color="#fffdf0" opacity={0.9} />
      <Path path={`M ${left + shoulder + 7} ${bottom - 4} L ${right - shoulder - 7} ${bottom - 4}`}
        style="stroke" strokeWidth={0.6} strokeCap="round" color="#c8a061" opacity={0.7} />
    </Canvas>
  </View>;
}
