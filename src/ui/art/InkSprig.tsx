import Svg, { Path } from 'react-native-svg';

import { inkPaint } from './inkPilot';

/** A printed leaf divider, outside the reading and touch order. */
export function InkSprig({ size = 42 }: { size?: number }) {
  return <Svg width={size} height={size / 2} viewBox="0 0 52 26" accessible={false} focusable={false} aria-hidden>
    <Path d="M3 22Q23 22 48 4" fill="none" stroke={inkPaint.accent} strokeWidth={1.8} />
    <Path d="M12 21Q5 17 6 11Q14 12 16 20M20 18Q14 11 16 5Q23 7 25 16M28 14Q25 6 28 2Q34 4 33 11M19 20Q26 26 33 21Q26 17 22 18M31 14Q38 18 46 13Q39 10 35 11" fill="#829074" />
  </Svg>;
}
