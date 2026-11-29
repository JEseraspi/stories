import { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';

const paperOutline = 'M24 4 H276 C282 4 286 7 288 12 L294 20 C296 23 297 26 297 30 V62 C297 72 290 80 280 80 H20 C10 80 3 72 3 62 V30 C3 26 4 23 6 20 L12 12 C14 7 18 4 24 4 Z';
const innerKeyline = 'M25 8 H275 C280 8 283 10 285 15 L290 22 C292 25 293 27 293 31 V61 C293 69 287 76 279 76 H21 C13 76 7 69 7 61 V31 C7 27 8 25 10 22 L15 15 C17 10 20 8 25 8 Z';

/** Decorative parchment follows the live label's measured size. */
export function StoryBookNameplateArtwork({ selected }: { selected: boolean }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const paper = `nameplate-paper-${id}`;
  const gold = `nameplate-gold-${id}`;
  return <View pointerEvents="none" accessible={false} aria-hidden accessibilityElementsHidden
    importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>
    <Svg width="100%" height="100%" viewBox="0 0 300 84" preserveAspectRatio="none"
      accessible={false} focusable={false} aria-hidden>
      <Defs>
        <LinearGradient id={paper} x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%" stopColor="#fffbed" />
          <Stop offset="24%" stopColor="#fff5df" />
          <Stop offset="70%" stopColor="#ffedc9" />
          <Stop offset="100%" stopColor="#edce96" />
        </LinearGradient>
        <LinearGradient id={gold} x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%" stopColor={selected ? '#f3c86d' : '#d2a969'} />
          <Stop offset="30%" stopColor="#fff1c0" />
          <Stop offset="67%" stopColor={selected ? '#c58c32' : '#b68a4e'} />
          <Stop offset="100%" stopColor="#8d5d2c" />
        </LinearGradient>
      </Defs>
      <Path d={paperOutline} transform="translate(0 2)" fill="#3a1c0d" opacity={0.25} />
      <Path d={paperOutline} fill={`url(#${paper})`} stroke={`url(#${gold})`} strokeWidth={2} />
      <Path d={innerKeyline} fill="none" stroke="#fffbed" strokeWidth={1.5} />
      <Path d="M25 11 H275 M22 73 H138 M162 73 H278" fill="none"
        stroke={selected ? '#c99744' : '#c6a16d'} strokeWidth={0.7} opacity={0.65} />
      <Path d="M12 13 L18 20 L8 25 M288 13 L282 20 L292 25" fill="none"
        stroke="#d6b275" strokeWidth={0.9} opacity={0.55} />
      {[false, true].map(mirrored => <G key={String(mirrored)}
        transform={mirrored ? 'translate(300 0) scale(-1 1)' : undefined}
        fill="#ba8e4d" opacity={0.42}>
        <Path d="M15 29 Q20 40 14 53 M14 57 Q11 66 21 69" fill="none"
          stroke="#ac7f40" strokeWidth={0.8} strokeLinecap="round" />
        <Path d="M17 38 C10 38 10 32 13 32 Q18 32 17 38 Z M17 43 C23 39 23 34 20 35 Q16 36 17 43 Z M15 49 C9 48 8 43 11 43 Q16 43 15 49 Z M14 63 C20 58 22 62 19 65 Q16 67 14 63 Z" />
      </G>)}
      <Path d="M150 70 L153 74 L150 78 L147 74 Z" fill={selected ? '#be872f' : '#c39a5b'} />
      <Path d="M149 72 L150 71 L151 73" fill="none" stroke="#fff7df" strokeWidth={0.6} />
    </Svg>
  </View>;
}
