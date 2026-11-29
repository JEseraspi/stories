import { Circle, Group, Line, LinearGradient, RadialGradient, vec } from '@shopify/react-native-skia';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { getShootingStarFrame, getShootingStarLayout, type ShootingStarTrack } from './homeShootingStarConfig';

export function ShootingStar({ track, clock }: { track: ShootingStarTrack; clock: SharedValue<number> }) {
  const dx = track.end.x - track.start.x;
  const dy = track.end.y - track.start.y;
  const distance = Math.hypot(dx, dy);
  const tip = vec(-dx / distance * track.tailLength, -dy / distance * track.tailLength);
  const head = vec(0, 0);
  const frame = useDerivedValue(() => getShootingStarFrame(clock.value, track.startsAt, track.duration));
  const transform = useDerivedValue(() => [
    { translateX: track.start.x + dx * frame.value.progress },
    { translateY: track.start.y + dy * frame.value.progress },
  ]);
  const opacity = useDerivedValue(() => frame.value.opacity);
  const tail = useDerivedValue(() => [{ scale: frame.value.trailScale }]);

  return <Group transform={transform} opacity={opacity}>
    <Group transform={tail}>
      <Line p1={tip} p2={head} strokeWidth={6} strokeCap="round" opacity={0.16}>
        <LinearGradient start={tip} end={head} colors={['#a8d4ff00', '#b9deff88', '#e5f3ff']} />
      </Line>
      <Line p1={tip} p2={head} strokeWidth={1.8} strokeCap="round">
        <LinearGradient start={tip} end={head} colors={['#a8d4ff00', '#bedfff77', '#fff5d9']} />
      </Line>
    </Group>
    <Circle cx={0} cy={0} r={7}>
      <RadialGradient c={head} r={7} colors={['#fff5dcbb', '#b8ddff33', '#b8ddff00']} />
    </Circle>
    <Circle cx={0} cy={0} r={1.8} color="#fff7df" />
  </Group>;
}

/** Two occasional flybys; scenery only, with no hits, timers, or callbacks. */
export function HomeShootingStars({ width, height, clock }: {
  width: number; height: number; clock: SharedValue<number>;
}) {
  const layout = getShootingStarLayout(width, height);
  return <Group clip={layout.clip}>
    {layout.tracks.map((track, index) => <ShootingStar key={index} track={track} clock={clock} />)}
  </Group>;
}
