import { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';

import type { SettingsIconName } from './SettingsArtwork';

export type { SettingsIconName } from './SettingsArtwork';

const PANEL_WIDTH = 408;

function panelOutline(height: number, inset = 0) {
  const left = 3 + inset;
  const right = PANEL_WIDTH - left;
  const bottom = height - 4 - inset;
  const top = 5 + inset;
  return `M 48 ${top + 9}
    L 157 ${top + 9} C 181 ${top + 9} 187 ${top} 204 ${top}
    C 221 ${top} 227 ${top + 9} 251 ${top + 9} L 360 ${top + 9}
    C 377 ${top + 9} 385 ${top + 19} ${right - 17} ${top + 35}
    C ${right - 4} ${top + 39} ${right} ${top + 51} ${right} ${top + 70}
    L ${right} ${bottom - 66}
    C ${right} ${bottom - 43} ${right - 7} ${bottom - 30} ${right - 24} ${bottom - 26}
    C ${right - 27} ${bottom - 9} ${right - 39} ${bottom} ${right - 61} ${bottom}
    L ${left + 61} ${bottom}
    C ${left + 39} ${bottom} ${left + 27} ${bottom - 9} ${left + 24} ${bottom - 26}
    C ${left + 7} ${bottom - 30} ${left} ${bottom - 43} ${left} ${bottom - 66}
    L ${left} ${top + 70}
    C ${left} ${top + 51} ${left + 4} ${top + 39} ${left + 17} ${top + 35}
    C ${left + 20} ${top + 19} 31 ${top + 9} 48 ${top + 9} Z`;
}

function LeafSpray() {
  return <G fill="#c9a45d">
    <Path d="M20 87 C23 69 32 51 48 40" fill="none" stroke="#c9a45d" strokeWidth={1.15} strokeLinecap="round" />
    <Path d="M23 74 C13 72 13 62 16 58 C23 60 27 67 23 74 Z" />
    <Path d="M25 67 C26 57 35 54 40 55 C39 63 32 68 25 67 Z" />
    <Path d="M30 58 C20 56 22 47 26 44 C32 47 34 53 30 58 Z" />
    <Path d="M35 51 C36 42 43 38 49 38 C48 46 43 51 35 51 Z" />
    <Path d="M42 44 C42 35 50 32 55 32 C55 39 49 44 42 44 Z" />
    <Path d="M20 82 C13 80 12 75 13 71 C19 71 23 76 20 82 Z" />
  </G>;
}

/** Static SVG artwork uses no browser graphics contexts. Native Skia stays unchanged. */
export function SettingsPanelFrame({ width, height, bodyTop }: { width: number; height: number; bodyTop?: number }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  if (width <= 0 || height <= 0 || !Number.isFinite(width) || !Number.isFinite(height)) return null;
  const scale = width / PANEL_WIDTH;
  const designHeight = Math.max(height / scale, 210);
  const bodyY = bodyTop === undefined ? 99 : bodyTop / scale;
  const outline = panelOutline(designHeight);
  return <View pointerEvents="none" accessible={false} accessibilityElementsHidden
    importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>
    <Svg testID="settings-panel-svg" width={width} height={height} viewBox={`0 0 ${PANEL_WIDTH} ${height / scale}`}
      style={{ position: 'absolute', left: 0, top: 0, width, height, flexShrink: 0 }}
      focusable={false} aria-hidden>
      <Defs>
        <LinearGradient id={`settings-paper-${id}`} x1={0} y1={0} x2={408} y2={designHeight} gradientUnits="userSpaceOnUse">
          <Stop offset={0} stopColor="#fff7e7" /><Stop offset={0.25} stopColor="#f8e5c5" />
          <Stop offset={0.65} stopColor="#fff5df" /><Stop offset={1} stopColor="#f7dfb8" />
        </LinearGradient>
      </Defs>
      <Path d={outline} fill={`url(#settings-paper-${id})`} />
      <Path d={outline} fill="none" stroke="#d5a660" strokeWidth={2.1} />
      <Path d={panelOutline(designHeight, 2)} fill="none" stroke="#fff8e9" strokeWidth={2.7} />
      <Path d={panelOutline(designHeight, 6)} fill="none" stroke="#ebcb94" strokeWidth={1.1} />
      <Path d={`M14 ${bodyY + 33} C14 ${bodyY + 12} 25 ${bodyY} 48 ${bodyY} L360 ${bodyY} C383 ${bodyY} 394 ${bodyY + 12} 394 ${bodyY + 33}
        L394 ${designHeight - 73} C394 ${designHeight - 47} 383 ${designHeight - 35} 359 ${designHeight - 35}
        L49 ${designHeight - 35} C25 ${designHeight - 35} 14 ${designHeight - 47} 14 ${designHeight - 73} Z`}
        fill="#fff7e5" opacity={0.65} />
      <Path d={`M14 ${bodyY + 33} C14 ${bodyY + 12} 25 ${bodyY} 48 ${bodyY} L360 ${bodyY} C383 ${bodyY} 394 ${bodyY + 12} 394 ${bodyY + 33}`}
        fill="none" stroke="#e7c895" strokeWidth={1} />
      <LeafSpray />
      <G transform={`translate(${PANEL_WIDTH} 0) scale(-1 1)`}><LeafSpray /></G>
      <Path d="M204 18 L207 24 L214 27 L207 30 L204 36 L201 30 L194 27 L201 24 Z" fill="#d4a55d" />
      <G transform={`translate(0 ${bodyY - 99})`}>
        <Path d="M169 82 L193 82 M215 82 L239 82" fill="none" stroke="#c48b49" strokeWidth={0.9} />
        <Path d="M204 76 L206 80 L210 79 L208 83 L210 86 L206 86 L204 90 L202 86 L198 86 L200 83 L198 79 L202 80 Z" fill="#925128" />
        <Circle cx={194} cy={82} r={0.85} fill="#ad783d" /><Circle cx={214} cy={82} r={0.85} fill="#ad783d" />
      </G>
    </Svg>
  </View>;
}

function Speaker({ color }: { color: string }) {
  return <G fill={color}>
    <Path d="M3 9 L7 9 L12 5 L12 19 L7 15 L3 15 Z" />
    <Path d="M15 8 C18 10 18 14 15 16 M18 5 C23 9 23 15 18 19" fill="none" stroke={color}
      strokeWidth={1.7} strokeLinecap="round" />
  </G>;
}

function IconDrawing({ name, color }: { name: SettingsIconName; color: string }) {
  switch (name) {
    case 'volume':
    case 'sound': return <Speaker color={color} />;
    case 'language': return <G fill="none" stroke={color} strokeWidth={1.5}>
      <Circle cx={12} cy={12} r={9.3} />
      <Path d="M3 12 H21 M4.8 6.8 C9 9 15 9 19.2 6.8 M4.8 17.2 C9 15 15 15 19.2 17.2 M12 2.7 C6.7 7.2 6.7 16.8 12 21.3 M12 2.7 C17.3 7.2 17.3 16.8 12 21.3 M12 2.7 V21.3" />
    </G>;
    case 'voice': return <G fill={color}>
      <Path d="M13 3 C18 2 21 6 20 10 L22 13 L19 14 C19 17 18 18 15 18 L15 21 C12 22 8 20 7 18 C10 16 11 14 10 11 C8 7 9 4 13 3 Z" />
      <Path d="M6 8 C3 10 3 13 6 15 M3 5 C-1 9 -1 14 3 18" fill="none" stroke={color} strokeWidth={1.4} strokeLinecap="round" />
    </G>;
    case 'leaf': return <G>
      <Path d="M3 20 C1 9 9 3 22 2 C21 13 15 21 5 20 Z" fill={color} />
      <Path d="M2 23 C5 17 11 11 19 5 M8 15 L8 10 M12 11 L17 11" fill="none" stroke="#fff2ca" strokeWidth={0.95} strokeLinecap="round" />
    </G>;
    case 'grownups': return <G fill={color}>
      <Circle cx={7.4} cy={6.1} r={4.1} /><Circle cx={16.8} cy={6.3} r={4.3} />
      <Path d="M2 20 L2.5 15 C3 12 5 11 7.5 11 C10 11 11.5 13 11.5 16 L11.5 22 C7.5 22 4 21.5 2 20 Z" />
      <Path d="M13 22 L13 16 C13 13 14.4 11 17 11 C20.5 11 22 13 22.5 16 L23 20 C20 21.5 17 22 13 22 Z" />
    </G>;
    case 'back': return <Path d="M15 5 L8 12 L15 19" fill="none" stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" />;
    case 'chevron': return <Path d="M5 9 L12 16 L19 9" fill="none" stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" />;
    case 'play': return <Path d="M7 3.7 Q6 3.2 6 4.5 L6 19.5 Q6 20.8 7 20.3 L20 12.8 Q21 12 20 11.2 Z" fill={color} />;
    case 'check': return <Path d="M4.5 12 L9.5 17 L20 6.5" fill="none" stroke={color} strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round" />;
  }
}

/** Each browser icon stays decorative and readable without creating a WebGL canvas. */
export function SettingsIcon({ name, size = 28, color }: { name: SettingsIconName; size?: number; color?: string }) {
  const ink = color ?? (name === 'leaf' ? '#747b2b' : '#844b2c');
  return <View pointerEvents="none" accessible={false} accessibilityElementsHidden
    importantForAccessibility="no-hide-descendants" style={{ width: size, height: size, flexShrink: 0 }}>
    <Svg testID={`settings-icon-svg-${name}`} width={size} height={size} viewBox="0 0 24 24" focusable={false} aria-hidden>
      <IconDrawing name={name} color={ink} />
    </Svg>
  </View>;
}
