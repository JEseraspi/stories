import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

/** Fixed geometry avoids font-baseline and emoji-fallback shifts in navigation. */
export function MapNavigationIcon({ name, color, size = 24 }: {
  name: 'back' | 'settings'; color: string; size?: number;
}) {
  return <View testID={`map-navigation-icon-${name}`} pointerEvents="none" accessible={false}
    accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
    style={[styles.box, { width: size, height: size }]}>
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}
      strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" focusable={false} aria-hidden>
      {name === 'back' ? <Path d="M15.5 5 L8.5 12 L15.5 19" /> : <>
        <Path d="M10 2 H14 L14.5 5.2 L16.3 6.2 L19.3 5 L21.3 8.5 L18.9 10.6 V13.4
          L21.3 15.5 L19.3 19 L16.3 17.8 L14.5 18.8 L14 22 H10 L9.5 18.8 L7.7 17.8
          L4.7 19 L2.7 15.5 L5.1 13.4 V10.6 L2.7 8.5 L4.7 5 L7.7 6.2 L9.5 5.2 Z" />
        <Circle cx={12} cy={12} r={3.1} />
      </>}
    </Svg>
  </View>;
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
});
