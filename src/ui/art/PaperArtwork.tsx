import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

const artwork = {
  sheet: require('@/assets/art/ink/paper/sheet.png'),
  scroll: require('@/assets/art/ink/paper/scroll.png'),
  strip: require('@/assets/art/ink/paper/strip.png'),
  grain: require('@/assets/art/ink/paper/paper-grain.jpg'),
  pencil: require('@/assets/art/ink/paper/pencil-grain.png'),
} as const;

type Props = {
  variant?: keyof typeof artwork;
  style?: StyleProp<ViewStyle>;
};

/** Decorative underlay for live text and controls. Its bounds never affect layout. */
export function PaperArtwork({ variant = 'sheet', style }: Props) {
  return (
    <View pointerEvents="none" accessible={false} accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants" aria-hidden
      style={[styles.underlay, style]}>
      <Image testID={`paper-artwork-${variant}`} source={artwork[variant]} accessible={false}
        resizeMode="stretch" fadeDuration={0} style={styles.texture} />
    </View>
  );
}

const styles = StyleSheet.create({
  underlay: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  texture: { width: '100%', height: '100%' },
});
