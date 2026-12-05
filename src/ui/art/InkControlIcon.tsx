import Svg, { Circle, Path } from 'react-native-svg';

const paths = {
  play: 'M8 5.5 18 12 8 18.5Z',
  book: 'M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1Zm0 0v14',
  settings: 'M12 3v3m0 12v3M3 12h3m12 0h3M5.65 5.65l2.1 2.1m8.5 8.5 2.1 2.1m0-12.7-2.1 2.1m-8.5 8.5-2.1 2.1',
  exit: 'M11 4H5v16h6M9 12h12m-4-4 4 4-4 4',
  moon: 'M19 15A8 8 0 0 1 9 5 8 8 0 1 0 19 15Z',
  back: 'M15 6 9 12l6 6',
  next: 'm9 6 6 6-6 6',
  sound: 'M4 9h4l5-4v14l-5-4H4Zm13-1c3 2 3 6 0 8',
  mute: 'M4 9h4l5-4v14l-5-4H4Zm13 1 4 4m0-4-4 4',
  tap: 'M8 13V6a1.5 1.5 0 0 1 3 0v5l1-1a1.5 1.5 0 0 1 2 1l1-.5a1.5 1.5 0 0 1 2 1.3l1-.3a1.5 1.5 0 0 1 2 1.5v2.5c0 3.6-2 6-5.5 6H12c-2.1 0-3.6-1.2-4.8-2.8L4 14a1.5 1.5 0 0 1 2-2l2 2M5.5 6H3M8 3 6.5 1.5M13.5 5 15 3.5',
  stop: 'M7 7h10v10H7Z',
} as const;

/** Draw one consistent icon set; never rely on platform emoji substitution. */
export function InkControlIcon({ name, color, size = 21, filled = false }: {
  name: keyof typeof paths; color: string; size?: number; filled?: boolean;
}) {
  return <Svg testID={`ink-control-icon-${name}`} style={{ position: 'relative' }} width={size} height={size} viewBox="0 0 24 24"
    accessible={false} focusable={false} aria-hidden fill="none"
    stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    <Path d={paths[name]} fill={filled ? color : 'none'} />
    {name === 'settings' && <Circle cx={12} cy={12} r={4.3} />}
  </Svg>;
}
