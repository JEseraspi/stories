import { StyleSheet } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

type CoverDepthProps = {
  width: number; height: number; frontWidth: number; frontHeight: number;
  leather: string; spine: string; idPrefix: string;
};

/** The board projects beyond the paper, giving the closed cover a solid edge. */
export function BookCoverDepth({ width, height, frontWidth, frontHeight, leather, spine, idPrefix }: CoverDepthProps) {
  const lip = Math.min(4, (width - frontWidth) * 0.65, (height - frontHeight) * 0.7);
  const right = frontWidth + lip;
  const bottom = frontHeight + lip;
  return <Svg width={width} height={height} style={StyleSheet.absoluteFill}
    pointerEvents="none" accessible={false} focusable={false} aria-hidden>
    <Defs>
      <LinearGradient id={`${idPrefix}-board-side`} x1="0%" y1="0%" x2="100%" y2="0%">
        <Stop offset="0%" stopColor="#d7ab62" />
        <Stop offset="20%" stopColor={leather} />
        <Stop offset="65%" stopColor={spine} />
        <Stop offset="100%" stopColor="#030b0b" />
      </LinearGradient>
      <LinearGradient id={`${idPrefix}-board-bottom`} x1="0%" y1="0%" x2="0%" y2="100%">
        <Stop offset="0%" stopColor="#e3ba71" />
        <Stop offset="25%" stopColor={leather} />
        <Stop offset="75%" stopColor={spine} />
        <Stop offset="100%" stopColor="#030908" />
      </LinearGradient>
    </Defs>
    <Path d={`M3 ${frontHeight - 5} H${frontWidth} V${bottom + 1} H7 Q2 ${bottom + 1} 3 ${frontHeight - 5} Z`}
      fill="#050905" opacity={0.65} />
    <Path d={`M${frontWidth - 3} 3 L${right} ${5 + lip} V${bottom - 2}
      Q${right} ${bottom} ${right - 2} ${bottom} L${frontWidth - 3} ${frontHeight - 2} Z`}
      fill={`url(#${idPrefix}-board-side)`} stroke="#392b15" strokeWidth={0.6} />
    <Path d={`M1 ${frontHeight - 5} H${frontWidth - 2} L${right} ${bottom - 2}
      Q${right - 1} ${bottom} ${right - 5} ${bottom} H8 Q2 ${bottom} 1 ${frontHeight - 5} Z`}
      fill={`url(#${idPrefix}-board-bottom)`} stroke="#0b140e" strokeWidth={0.7} />
    <Path d={`M5 ${frontHeight - 2} H${frontWidth - 3} L${right - 1} ${bottom - 1}`}
      fill="none" stroke="#f0ca80" strokeWidth={0.8} opacity={0.8} />
    <Path d={`M${right - 0.8} ${10 + lip} V${bottom - 5}`}
      fill="none" stroke="#b69254" strokeWidth={0.7} opacity={0.7} />
  </Svg>;
}

/** Soft inner shadows make the illustration sit beneath the leather frame. */
export function BookIllustrationInset({ idPrefix }: { idPrefix: string }) {
  return <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none"
    style={StyleSheet.absoluteFill} pointerEvents="none" accessible={false} focusable={false} aria-hidden>
    <Defs>
      <LinearGradient id={`${idPrefix}-inset-top`} x1="0%" y1="0%" x2="0%" y2="100%">
        <Stop offset="0%" stopColor="#030907" stopOpacity={0.75} />
        <Stop offset="100%" stopColor="#030907" stopOpacity={0} />
      </LinearGradient>
      <LinearGradient id={`${idPrefix}-inset-left`} x1="0%" y1="0%" x2="100%" y2="0%">
        <Stop offset="0%" stopColor="#020806" stopOpacity={0.8} />
        <Stop offset="100%" stopColor="#020806" stopOpacity={0} />
      </LinearGradient>
      <LinearGradient id={`${idPrefix}-inset-right`} x1="100%" y1="0%" x2="0%" y2="0%">
        <Stop offset="0%" stopColor="#06100b" stopOpacity={0.5} />
        <Stop offset="100%" stopColor="#06100b" stopOpacity={0} />
      </LinearGradient>
      <LinearGradient id={`${idPrefix}-inset-bottom`} x1="0%" y1="100%" x2="0%" y2="0%">
        <Stop offset="0%" stopColor="#020806" stopOpacity={0.5} />
        <Stop offset="100%" stopColor="#020806" stopOpacity={0} />
      </LinearGradient>
    </Defs>
    <Rect width={100} height={5} fill={`url(#${idPrefix}-inset-top)`} />
    <Rect width={5} height={100} fill={`url(#${idPrefix}-inset-left)`} />
    <Rect x={96} width={4} height={100} fill={`url(#${idPrefix}-inset-right)`} />
    <Rect y={96} width={100} height={4} fill={`url(#${idPrefix}-inset-bottom)`} />
    <Path d="M1 99 H99 V1" fill="none" stroke="#ffe8a3" strokeOpacity={0.2} strokeWidth={0.4} />
  </Svg>;
}
