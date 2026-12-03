import { type ReactNode, useId, useState } from 'react';
import { type LayoutChangeEvent, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { PaperArtwork } from '@/ui/art/PaperArtwork';
import { inkPaint } from '@/ui/art/inkPilot';

export const buttonMaterials = {
  gold: { colors: ['#ffe36c', '#ffc629', '#f4ae08'], text: '#39200b', fill: '#ffc629' },
  violet: { colors: ['#7955b0', '#523381', '#39205f'], text: '#fff8e7', fill: '#523381' },
  teal: { colors: ['#277e80', '#125758', '#093b40'], text: '#fff8e7', fill: '#125758' },
};

type Props = {
  tone?: keyof typeof buttonMaterials;
  children?: ReactNode;
  underlay?: ReactNode;
  style?: StyleProp<ViewStyle>;
  onLayout?: (event: LayoutChangeEvent) => void;
  materialTestID?: string;
  flat?: 'ink' | 'paper' | undefined;
};

/** Shared button paint; the caller owns the native target and its dimensions. */
export function ButtonSurface({ tone = 'gold', children, underlay, style, onLayout, materialTestID, flat }: Props) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const materialId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const paint = buttonMaterials[tone];
  const configuredRadius = StyleSheet.flatten([styles.surface, style])?.borderRadius ?? 34;
  const shortSide = Math.min(size.width, size.height);
  const radius = Math.max(0, Math.min(shortSide / 2, typeof configuredRadius === 'number'
    ? configuredRadius : parseFloat(configuredRadius) * shortSide / 100));

  const flatPaint = flat ? { backgroundColor: flat === 'ink' ? inkPaint.indigo : inkPaint.paper,
    borderColor: inkPaint.border, borderWidth: 1.5, shadowOpacity: 0, shadowRadius: 0, elevation: 0, overflow: 'hidden' as const } : undefined;
  return <View pointerEvents="none" style={[styles.surface, { backgroundColor: paint.fill }, style, flatPaint]}
    onLayout={event => {
      const { width, height } = event.nativeEvent.layout;
      setSize(current => current.width === width && current.height === height ? current : { width, height });
      onLayout?.(event);
    }}>
    {flat && <PaperArtwork variant={flat === 'ink' ? 'pencil' : 'grain'} />}
    {!flat && underlay}
    {!flat && size.width > 0 && (
      <Svg {...(materialTestID ? { testID: materialTestID } : {})} width={size.width} height={size.height}
        style={StyleSheet.absoluteFill} accessible={false} focusable={false} aria-hidden>
        <Defs><LinearGradient id={`button-material-${materialId}`} x1="0%" y1="0%" x2="0%" y2="100%">
          {paint.colors.map((color, index) => <Stop key={color} offset={`${index * 50}%`} stopColor={color} />)}
        </LinearGradient></Defs>
        <Rect x={1} y={1} width={Math.max(0, size.width - 2)} height={Math.max(0, size.height - 2)}
          rx={Math.max(0, radius - 1)} ry={Math.max(0, radius - 1)}
          fill={`url(#button-material-${materialId})`} />
        <Rect x={5} y={5} width={Math.max(0, size.width - 10)} height={Math.max(0, size.height - 10)}
          rx={Math.max(0, radius - 5)} ry={Math.max(0, radius - 5)}
          fill="none" stroke="#fff1bc" strokeWidth={1} opacity={0.7} />
        <Rect x={1.5} y={1.5} width={Math.max(0, size.width - 3)} height={Math.max(0, size.height - 3)}
          rx={Math.max(0, radius - 1.5)} ry={Math.max(0, radius - 1.5)}
          fill="none" stroke="#e8ba64" strokeWidth={2} />
      </Svg>
    )}
    {children}
  </View>;
}

const styles = StyleSheet.create({
  surface: { borderRadius: 34, shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 8, elevation: 5 },
});
