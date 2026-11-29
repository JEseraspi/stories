import { StyleSheet } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

export type BookSpineMotif = 'moon' | 'cloud' | 'shell' | 'star' | 'leaf';
type Size = { width: number; height: number; idPrefix: string };

function goldId(prefix: string) {
  return `book-gold-${prefix.replace(/[^a-zA-Z0-9_-]/g, '')}`;
}

function MetalGradient({ id }: { id: string }) {
  return <LinearGradient id={id} x1="0%" y1="0%" x2="100%" y2="100%">
    <Stop offset="0%" stopColor="#fff4bd" />
    <Stop offset="18%" stopColor="#ffd476" />
    <Stop offset="43%" stopColor="#bd731d" />
    <Stop offset="62%" stopColor="#ffe19a" />
    <Stop offset="82%" stopColor="#dc962b" />
    <Stop offset="100%" stopColor="#fff0ac" />
  </LinearGradient>;
}

const cornerPlate = 'M1 1 H39 Q38 7 31 7 Q26 7 25 13 Q24 20 17 22 Q9 24 9 31 Q9 38 1 39 Z';

/** Sculpted metal follows the cover corner, leaving the illustration exposed. */
function CornerPlate({ x, y, size, metal, flipX = 1, flipY = 1 }: {
  x: number; y: number; size: number; metal: string; flipX?: number; flipY?: number;
}) {
  return <G transform={`translate(${x} ${y}) scale(${size * flipX / 40} ${size * flipY / 40})`}>
    <Path d={cornerPlate} fill="#42290e" stroke="#63370c" strokeWidth={2.8}
      transform="translate(1.2 1.5)" />
    <Path d={cornerPlate} fill={`url(#${metal})`} stroke="#a6681d" strokeWidth={1.4} />
    <Path d="M2 37 V2 H37" fill="none" stroke="#fff1b2" strokeWidth={1.3}
      strokeLinecap="round" />
    <Path d="M4 34 V4 H34 M8 24 V8 H24" fill="none" stroke="#fff5bd" strokeWidth={1.2} />
    <Path d="M5 31 Q15 29 14 21 Q12 15 18 14 Q25 14 24 7 M9 13 Q8 8 13 9 Q18 10 16 14 Q14 18 11 16"
      fill="none" stroke="#855016" strokeWidth={1.7} strokeLinecap="round" />
    <Path d="M5 29 Q13 27 12 20 Q11 13 17 12 Q24 12 22 7 M10 12 Q10 9 13 10 Q16 11 14 14"
      fill="none" stroke="#fff0af" strokeWidth={1.1} strokeLinecap="round" />
    <Path d="M5 22 Q17 20 19 25 Q9 30 5 22 M22 5 Q20 17 25 19 Q30 9 22 5"
      fill="#f6c460" stroke="#9a5d15" strokeWidth={0.7} />
    <Path d="M7 22 L15 24 M22 7 L24 15" stroke="#fff4b6" strokeWidth={0.8} />
    <Circle cx={5} cy={5} r={1.5} fill="#fff8d0" stroke="#aa681d" strokeWidth={0.6} />
  </G>;
}

function EdgeVine({ x, y, scale, flipX = 1, flipY = 1 }: {
  x: number; y: number; scale: number; flipX?: number; flipY?: number;
}) {
  return <G transform={`translate(${x} ${y}) scale(${scale * flipX} ${scale * flipY})`}
    fill="none" strokeLinecap="round" strokeLinejoin="round">
    <Path d="M0 0 Q1 13 9 18 Q17 23 12 31 Q7 38 2 33 Q-1 29 3 26 Q8 24 9 28 M1 12 Q13 8 14 14 Q12 19 7 16 M12 31 Q19 39 10 47 Q4 51 3 58"
      stroke="#593410" strokeWidth={2.1} />
    <Path d="M0 -1 Q1 12 9 17 Q17 22 12 30 Q7 37 2 32 Q-1 28 3 25 Q8 23 9 27 M1 11 Q13 7 14 13 Q12 18 7 15 M12 30 Q19 38 10 46 Q4 50 3 57"
      stroke="#f6cc70" strokeWidth={1.15} />
    <Path d="M3 5 Q15 1 12 9 Q7 12 3 5 M13 37 Q23 33 19 42 Q15 46 13 37 M7 47 Q-3 44 1 53 Q4 55 7 47"
      fill="#e8b454" stroke="#fff0a3" strokeWidth={0.55} />
    <Path d="M2 16 Q5 21 7 20 M10 44 L12 41" stroke="#fff5bc" strokeWidth={0.55} />
  </G>;
}

/** Static gilding rides inside the existing animated book volume. */
export function BookCoverGilt({ width, height, idPrefix }: Size) {
  if (width < 20 || height < 30) return null;
  const id = goldId(idPrefix);
  const corner = Math.min(52, width * 0.23, height * 0.19);
  const vineScale = Math.min(0.9, width / 225);
  return <Svg testID={`book-cover-gilt-${idPrefix}`} width={width} height={height}
    style={StyleSheet.absoluteFill} pointerEvents="none" accessible={false} focusable={false} aria-hidden>
    <Defs><MetalGradient id={id} /></Defs>
    <Rect x={3} y={3} width={width - 6} height={height - 6} rx={6}
      fill="none" stroke="#50300f" strokeWidth={3.8} />
    <Rect x={3} y={3} width={width - 6} height={height - 6} rx={6}
      fill="none" stroke={`url(#${id})`} strokeWidth={2.2} />
    <Rect x={7} y={7} width={width - 14} height={height - 14} rx={4}
      fill="none" stroke="#ffdf83" strokeWidth={0.8} />
    <Path d={`M10 9 H${width - 10} M9 10 V${height - 10}`}
      stroke="#fff0ad" strokeWidth={0.7} opacity={0.6} fill="none" />
    <EdgeVine x={10} y={corner + 4} scale={vineScale} />
    <EdgeVine x={width - 10} y={corner + 4} scale={vineScale} flipX={-1} />
    <EdgeVine x={10} y={height - corner - 4} scale={vineScale} flipY={-1} />
    <EdgeVine x={width - 10} y={height - corner - 4} scale={vineScale} flipX={-1} flipY={-1} />
    <CornerPlate x={2.5} y={2.5} size={corner} metal={id} />
    <CornerPlate x={width - 2.5} y={2.5} size={corner} metal={id} flipX={-1} />
    <CornerPlate x={2.5} y={height - 2.5} size={corner * 0.88} metal={id} flipY={-1} />
    <CornerPlate x={width - 2.5} y={height - 2.5} size={corner * 0.88} metal={id} flipX={-1} flipY={-1} />
  </Svg>;
}

const motifPaths: Readonly<Record<BookSpineMotif, string>> = {
  moon: 'M17.5 2 C7 -1 1 6 3 14 C5 23 17 25 22 16 C10 20 6 7 17.5 2 Z',
  cloud: 'M6 20 C-1 20 -1 11 5 10 C3 2 16 -1 19 8 C26 8 27 20 19 20 Z',
  shell: 'M11 23 L2 13 C-3 3 7 -1 11 4 C15 -1 25 3 22 12 L14 23 Z M12 6 V21 M5 6 L11 21 M19 6 L13 21 M2 11 L10 21 M22 11 L14 21',
  star: 'M12 1 L15 9 L24 9 L17 15 L20 24 L12 19 L4 24 L7 15 L0 9 L9 9 Z',
  leaf: 'M4 23 C-1 11 5 1 23 1 C24 16 13 24 4 23 Z M3 24 L18 7 M7 19 L7 12 M12 14 L20 14',
};

function Motif({ motif, x, y, size, metal }: {
  motif: BookSpineMotif; x: number; y: number; size: number; metal: string;
}) {
  return <G transform={`translate(${x} ${y}) scale(${size / 24})`}>
    <Path d={motifPaths[motif]} fill="#56340f" stroke="#56340f" strokeWidth={0.6}
      transform="translate(.7 .8)" />
    <Path d={motifPaths[motif]} fill={`url(#${metal})`} stroke="#ffe7a3" strokeWidth={0.55}
      strokeLinecap="round" strokeLinejoin="round" />
  </G>;
}

function SpineScroll({ x, y, scale }: { x: number; y: number; scale: number }) {
  return <G transform={`translate(${x} ${y}) scale(${scale})`} fill="none"
    stroke="#ecc477" strokeWidth={0.8} strokeLinecap="round">
    <Path d="M0 17 V-4 M0 11 Q-12 6 -11 -1 Q-9 -7 -5 -3 Q-3 1 -7 2 M0 11 Q12 6 11 -1 Q9 -7 5 -3 Q3 1 7 2 M-11 -9 Q0 -3 11 -9 M-7 8 Q0 6 7 8" />
    <Path d="M0 -12 L2 -8 L0 -4 L-2 -8 Z M-8 -1 Q-5 4 0 5 Q-4 0 -8 -1 M8 -1 Q5 4 0 5 Q4 0 8 -1"
      fill="#f4c765" strokeWidth={0.4} />
    <Circle cx={0} cy={19} r={1.1} fill="#ffe9aa" stroke="none" />
  </G>;
}

/** Raised binding bands and stamped motifs sit over the existing leather. */
export function BookSpineGilt({ width, height, motif, idPrefix }: Size & { motif: BookSpineMotif }) {
  if (width < 8 || height < 30) return null;
  const id = goldId(idPrefix);
  const stampSize = Math.min(width * 0.7, height * 0.12);
  const scrollScale = Math.min(width / 28, 1.2, height / 210);
  return <Svg testID={`book-spine-gilt-${idPrefix}`} width={width} height={height}
    style={StyleSheet.absoluteFill} pointerEvents="none" accessible={false} focusable={false} aria-hidden>
    <Defs>
      <MetalGradient id={id} />
      <LinearGradient id={`${id}-band`} x1="0%" y1="0%" x2="0%" y2="100%">
        <Stop offset="0%" stopColor="#a66a22" />
        <Stop offset="16%" stopColor="#fff1b6" />
        <Stop offset="32%" stopColor="#eac16b" />
        <Stop offset="62%" stopColor="#bd8531" />
        <Stop offset="87%" stopColor="#7c4c19" />
        <Stop offset="100%" stopColor="#e6b957" />
      </LinearGradient>
      <LinearGradient id={`${id}-band-rounding`} x1="0%" y1="0%" x2="100%" y2="0%">
        <Stop offset="0%" stopColor="#241a0d" stopOpacity={0.7} />
        <Stop offset="24%" stopColor="#301d09" stopOpacity={0} />
        <Stop offset="50%" stopColor="#fff6ce" stopOpacity={0.24} />
        <Stop offset="74%" stopColor="#40270e" stopOpacity={0.15} />
        <Stop offset="100%" stopColor="#21160a" stopOpacity={0.78} />
      </LinearGradient>
    </Defs>
    <Path d={`M2.5 8 V${height - 8} M${width - 2.5} 8 V${height - 8}`}
      stroke="#ffe3a4" strokeWidth={0.55} opacity={0.45} />
    {[0.08, 0.3, 0.57, 0.78, 0.95].map(fraction => {
      const bandHeight = Math.min(8, Math.max(2, height * 0.022));
      const y = Math.min(height - bandHeight - 3, height * fraction);
      const rise = Math.min(3, width * 0.08, bandHeight * 0.55);
      const band = `M1 ${y + 1} Q${width / 2} ${y - rise} ${width - 1} ${y + 1}
        V${y + bandHeight} Q${width / 2} ${y + bandHeight - rise} 1 ${y + bandHeight} Z`;
      return <G key={fraction}>
        <Path d={band} transform="translate(0 1.8)" fill="#160f08"
          stroke="#251a0b" strokeWidth={1.2} opacity={0.8} />
        <Path d={band} fill={`url(#${id}-band)`} stroke="#9d6b28" strokeWidth={0.65} />
        <Path d={band} fill={`url(#${id}-band-rounding)`} />
        <Path d={`M2 ${y + 1.15} Q${width / 2} ${y - rise + 0.2} ${width - 2} ${y + 1.15}`}
          fill="none" stroke="#fff4c2" strokeWidth={0.9} opacity={0.9} />
        <Path d={`M2 ${y + bandHeight - 0.6} Q${width / 2} ${y + bandHeight - rise - 0.6}
          ${width - 2} ${y + bandHeight - 0.6}`}
          fill="none" stroke="#5b3812" strokeWidth={0.7} opacity={0.75} />
      </G>;
    })}
    <SpineScroll x={width / 2} y={height * 0.175} scale={scrollScale} />
    <SpineScroll x={width / 2} y={height * 0.68} scale={scrollScale * 0.65} />
    <Motif motif={motif} x={(width - stampSize) / 2} y={height * 0.43 - stampSize / 2}
      size={stampSize} metal={id} />
    <Motif motif="star" x={(width - stampSize * 0.66) / 2} y={height * 0.865 - stampSize * 0.33}
      size={stampSize * 0.66} metal={id} />
  </Svg>;
}

const cartouche = 'M42 8 H128 L140 4 L150 8 L160 4 L172 8 H258 C264 14 280 12 281 25 L292 38 L281 51 C280 65 264 62 258 68 H172 L160 72 L150 68 L140 72 L128 68 H42 C36 62 20 65 19 51 L8 38 L19 25 C20 12 36 14 42 8 Z';

/** Live native cover titles are placed above this ornamental jewel plaque. */
export function BookTitleCartouche({ width, height, color, idPrefix }: Size & { color: string }) {
  if (width <= 0 || height <= 0) return null;
  const id = goldId(idPrefix);
  return <Svg testID={`book-title-cartouche-${idPrefix}`} width={width} height={height}
    viewBox="0 0 300 76" preserveAspectRatio="none" style={StyleSheet.absoluteFill}
    pointerEvents="none" accessible={false} focusable={false} aria-hidden>
    <Defs>
      <MetalGradient id={id} />
      <LinearGradient id={`${id}-bevel`} x1="0%" y1="0%" x2="0%" y2="100%">
        <Stop offset="0%" stopColor="#fff0af" />
        <Stop offset="26%" stopColor="#dfb45e" />
        <Stop offset="54%" stopColor="#8d581d" />
        <Stop offset="78%" stopColor="#c28d37" />
        <Stop offset="100%" stopColor="#6c4216" />
      </LinearGradient>
      <LinearGradient id={`${id}-jewel`} x1="0%" y1="0%" x2="0%" y2="100%">
        <Stop offset="0%" stopColor="#ffffff" stopOpacity={0.18} />
        <Stop offset="32%" stopColor={color} stopOpacity={0} />
        <Stop offset="66%" stopColor="#000000" stopOpacity={0.1} />
        <Stop offset="100%" stopColor="#000000" stopOpacity={0.56} />
      </LinearGradient>
    </Defs>
    <Path d={cartouche} transform="translate(0 1.2)" fill="#211609" stroke="#211609"
      strokeWidth={4.8} opacity={0.8} />
    <Path d={cartouche} fill={`url(#${id}-bevel)`} stroke="#86561f" strokeWidth={2.7} />
    <Path d={cartouche} transform="translate(3 .7) scale(.98 .945)" fill={color}
      stroke="#633e18" strokeWidth={1.3} />
    <Path d={cartouche} transform="translate(3 .7) scale(.98 .945)" fill={`url(#${id}-jewel)`} />
    <Path d="M43 9 H128 L140 5 L150 9 L160 5 L172 9 H257 Q266 15 278 17
      M20 27 L10 38 M280 27 L290 38"
      fill="none" stroke="#ffeeb2" strokeWidth={1.25} strokeLinecap="round" />
    <Path d="M43 13 H132 L141 10 L150 13 L159 10 L168 13 H257 Q261 20 274 20
      Q271 29 285 38 Q271 47 274 56 Q261 56 257 63 H168 L159 66 L150 63 L141 66 L132 63 H43
      Q39 56 26 56 Q29 47 15 38 Q29 29 26 20 Q39 20 43 13 Z"
      fill="none" stroke="#f2cd78" strokeWidth={0.8} />
    <Path d="M47 15 H129 M171 15 H253" stroke="#fff1b3" strokeWidth={0.6} opacity={0.65} />
    <G fill="none" stroke="#e4b45e" strokeWidth={0.9}>
      <Path d="M30 23 Q42 26 31 34 Q23 39 31 45 Q39 48 31 54 M24 29 Q20 22 27 21 Q34 20 31 25 M27 47 Q20 53 27 57 Q34 58 31 52" />
      <Path d="M270 23 Q258 26 269 34 Q277 39 269 45 Q261 48 269 54 M276 29 Q280 22 273 21 Q266 20 269 25 M273 47 Q280 53 273 57 Q266 58 269 52" />
    </G>
    <Path d="M150 0 L152 5 L158 7 L152 9 L150 14 L148 9 L142 7 L148 5 Z
      M150 62 L152 67 L158 69 L152 71 L150 76 L148 71 L142 69 L148 67 Z"
      fill={`url(#${id})`} stroke="#ffe9a0" strokeWidth={0.35} />
  </Svg>;
}
