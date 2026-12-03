import { Image, StyleSheet, View } from 'react-native';

const plates = {
  opening: require('@/assets/art/ink/opening.jpg'),
  home: require('@/assets/art/ink/home.jpg'),
  settings: require('@/assets/art/ink/settings.jpg'),
  dewdrop: require('@/assets/art/ink/dewdrop.jpg'),
} as const;

/** Decorative bundled plates never take focus or intercept the native UI. */
export function InkPlate({ scene }: { scene: keyof typeof plates }) {
  return (
    <View testID={`ink-plate-${scene}`} pointerEvents="none" accessible={false}
      accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>
      <Image source={plates[scene]} resizeMode="cover" accessible={false} fadeDuration={0}
        style={styles.image} />
    </View>
  );
}
const styles = StyleSheet.create({ image: { width: '100%', height: '100%' } });
