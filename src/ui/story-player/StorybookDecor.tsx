import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

function GiltCorner({ color, size }: { color: string; size: number }) {
  return <Svg accessible={false} width={size} height={size} viewBox="0 0 62 62" fill="none">
    <Path d="M6 53V17Q6 6 17 6H53M11 42V19Q11 11 19 11H42" stroke={color} strokeWidth={.8} opacity={.66} />
    <Path d="M11 36C15 25 25 15 36 11M12 28C10 22 13 16 18 14C19 20 17 25 12 28ZM21 19C21 13 25 9 31 10C29 15 26 18 21 19Z"
      stroke={color} strokeWidth={.9} />
    <Path d="M15 31C21 31 25 27 25 22C19 22 16 25 15 31ZM29 16C35 17 40 14 42 10C36 8 31 11 29 16Z"
      fill={color} opacity={.4} />
    <Path d="M13 8L15 12L19 14L15 16L13 20L11 16L7 14L11 12Z" fill={color} />
    <Circle cx={47} cy={6} r={1.3} fill={color} />
    <Circle cx={6} cy={47} r={1.3} fill={color} />
  </Svg>;
}

/** Quiet gilt at the edges; all reading and activation remain native. */
export function StorybookCorners({ color = '#b38a4c', inset = 7, size = 62 }: { color?: string; inset?: number; size?: number }) {
  return <View pointerEvents="none" accessible={false} accessibilityElementsHidden
    importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>
    <View style={[styles.corner, { width: size, height: size, top: inset, left: inset }]}><GiltCorner color={color} size={size} /></View>
    <View style={[styles.corner, styles.mirrorX, { width: size, height: size, top: inset, right: inset }]}><GiltCorner color={color} size={size} /></View>
    <View style={[styles.corner, styles.mirrorY, { width: size, height: size, bottom: inset, left: inset }]}><GiltCorner color={color} size={size} /></View>
    <View style={[styles.corner, styles.mirrorBoth, { width: size, height: size, bottom: inset, right: inset }]}><GiltCorner color={color} size={size} /></View>
  </View>;
}

/** The bound edge of the illustrated page, drawn without a texture asset. */
export function StorybookSpine() {
  return <View pointerEvents="none" accessible={false} accessibilityElementsHidden
    importantForAccessibility="no-hide-descendants" style={styles.spine}>
    <Svg accessible={false} width="100%" height="100%" viewBox="0 0 20 100" preserveAspectRatio="none">
      <Defs><LinearGradient id="storybook-spine" x1="0" y1="0" x2="1" y2="0">
        <Stop offset="0" stopColor="#685037" stopOpacity={.35} />
        <Stop offset={.17} stopColor="#b28b50" stopOpacity={.22} />
        <Stop offset={.5} stopColor="#fff6de" stopOpacity={.7} />
        <Stop offset="1" stopColor="#fff6de" stopOpacity={0} />
      </LinearGradient></Defs>
      <Rect width={20} height={100} fill="url(#storybook-spine)" />
      <Path d="M3 0V100M6 0V100" stroke="#b7955b" strokeWidth={.55} opacity={.28} />
    </Svg>
  </View>;
}

/** A small closing illustration that remains still in every motion mode. */
export function MoonlitSeal() {
  return <View pointerEvents="none" accessible={false} accessibilityElementsHidden
    importantForAccessibility="no-hide-descendants" style={styles.seal}>
    <Svg accessible={false} width={124} height={96} viewBox="0 0 124 96" fill="none">
      <Defs>
        <LinearGradient id="storybook-moon" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#f7db8c" /><Stop offset={.5} stopColor="#e3b755" />
          <Stop offset="1" stopColor="#b47a2c" />
        </LinearGradient>
      </Defs>
      <Ellipse cx={62} cy={45} rx={33} ry={33} fill="#ead6a5" opacity={.28} />
      <Circle cx={62} cy={45} r={37} stroke="#bd9555" strokeWidth={.7} strokeDasharray="1 5" opacity={.55} />
      <Path d="M73 18C46 10 35 46 55 61C64 68 76 67 84 59C60 65 45 35 73 18Z"
        fill="url(#storybook-moon)" stroke="#ac7e35" strokeWidth={.9} />
      <Path d="M53 27C43 38 47 54 57 59" stroke="#fff4c6" strokeWidth={1.2} strokeLinecap="round" />
      <G fill="#b58b46">
        <Path d="M84 23L86 29L92 31L86 33L84 39L82 33L76 31L82 29Z" />
        <Path d="M36 17L37 20L40 21L37 22L36 25L35 22L32 21L35 20Z" />
        <Path d="M92 48L93 51L96 52L93 53L92 56L91 53L88 52L91 51Z" />
        <Circle cx={72} cy={8} r={1.3} /><Circle cx={26} cy={40} r={1.2} /><Circle cx={76} cy={47} r={1.5} />
      </G>
      <G stroke="#ae8c52" strokeWidth={.8} strokeLinecap="round">
        <Path d="M55 84C34 83 22 70 20 55M69 84C90 83 102 70 104 55" />
        <Path d="M23 66C17 64 15 60 16 55C21 57 23 61 23 66ZM28 74C22 74 18 71 17 67C23 67 27 70 28 74ZM38 81C31 82 27 79 25 75C31 74 36 76 38 81Z"
          fill="#d9c397" />
        <Path d="M101 66C107 64 109 60 108 55C103 57 101 61 101 66ZM96 74C102 74 106 71 107 67C101 67 97 70 96 74ZM86 81C93 82 97 79 99 75C93 74 88 76 86 81Z"
          fill="#d9c397" />
      </G>
      <Path d="M62 79L65 83L62 87L59 83Z" fill="#b58b46" />
    </Svg>
  </View>;
}

export function StorybookRule() {
  return <View pointerEvents="none" accessible={false} accessibilityElementsHidden
    importantForAccessibility="no-hide-descendants" style={styles.rule}>
    <View style={styles.ruleLine} />
    <Svg accessible={false} width={34} height={18} viewBox="0 0 34 18" fill="none">
      <Path d="M17 3L20 9L17 15L14 9Z" fill="#ba9558" />
      <Path d="M2 9H10M24 9H32" stroke="#ba9558" strokeWidth={.8} />
      <Circle cx={10} cy={9} r={1.1} fill="#ba9558" /><Circle cx={24} cy={9} r={1.1} fill="#ba9558" />
    </Svg>
    <View style={styles.ruleLine} />
  </View>;
}

const styles = StyleSheet.create({
  corner: { position: 'absolute', width: 62, height: 62 },
  mirrorX: { transform: [{ scaleX: -1 }] },
  mirrorY: { transform: [{ scaleY: -1 }] },
  mirrorBoth: { transform: [{ scaleX: -1 }, { scaleY: -1 }] },
  spine: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 20 },
  seal: { alignItems: 'center', justifyContent: 'center' },
  rule: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  ruleLine: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: '#c8aa76', opacity: .65 },
});
