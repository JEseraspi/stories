import Svg, { Path } from 'react-native-svg';

import { inkPaint } from '@/ui/art/inkPilot';

/** Filled ink silhouettes from the illustrated Home menu. */
export function HomeMenuIcon({ name, compact }: {
  name: 'book' | 'settings' | 'moon';
  compact: boolean;
}) {
  const width = name === 'book' ? (compact ? 39 : 54) : (compact ? 28 : 36);
  const height = compact ? 29 : 38;
  return (
    <Svg testID={`home-menu-icon-${name}`} width={width} height={height} viewBox={name === 'book' ? '0 0 48 36' : '0 0 36 36'}
      accessible={false} focusable={false} aria-hidden>
      {name === 'book' && <>
        <Path d="M4 10 1 31C10 30 18 28 24 33C31 28 39 30 47 31L44 10" fill="none"
          stroke={inkPaint.light} strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round" />
        <Path d="M7 5C13 3 19 4 23 8L23 29C19 26 12 25 4 27ZM25 8C30 4 36 3 41 5L44 27C36 25 30 26 25 29Z"
          fill={inkPaint.light} />
        <Path d="m34 8 1.6 3.5 3.8.6-2.8 2.7.7 3.8-3.3-1.9-3.3 1.9.6-3.8-2.7-2.7 3.8-.6Z"
          fill={inkPaint.indigo} />
      </>}
      {name === 'settings' && <Path fill={inkPaint.pencil} fillRule="evenodd"
        d="M14 2h8l.8 4.9 2 .9 4.2-2.8 5.6 5.6-2.8 4.2.9 2 4.3.8v7l-5 .8-1 2 2.6 4.1-5.4 4.4-4-2.8-2 .8-.8 4.1h-7l-.9-4.1-2-.8-4 2.8L2 31.5l2.6-4.1-1-2-4.6-.8v-7l4.3-.8.9-2L1.5 10.6 7 5l4.2 2.8 2-.9Zm4 11.2a7 7 0 1 0 0 14 7 7 0 0 0 0-14Z"
        transform="translate(2 0) scale(.89)" />}
      {name === 'moon' && <Path fill={inkPaint.pencil}
        d="M19.8 2.1C11.2 1.3 3.2 7.9 2.9 17c-.4 9.1 6.8 16.4 15.6 16.6 6.8.2 12.6-4 14.9-9.8C21.6 29 12.6 15.5 19.8 2.1Z" />}
    </Svg>
  );
}
