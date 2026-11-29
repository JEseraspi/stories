import { Circle, Group, Path, RadialGradient, vec } from '@shopify/react-native-skia';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { ShootingStar } from './HomeShootingStars';
import { motion } from './motion';
import { nameSkyHalo, nameStarGlow, type getNameSkyLayout, type NameSkyStar } from './nameSkyMath';
import { useAmbientCycle } from './useAmbientCycle';

const glint = 'M0 -4 Q0.7 -0.7 4 0 Q0.7 0.7 0 4 Q-0.7 0.7 -4 0 Q-0.7 -0.7 0 -4 Z';

function SkyStar({ star, clock, motionEnabled }: {
  star: NameSkyStar; clock: SharedValue<number>; motionEnabled: boolean;
}) {
  const opacity = useDerivedValue(() => nameStarGlow(clock.value, star.phase, motionEnabled));
  return <Group transform={[{ translateX: star.x }, { translateY: star.y }]} opacity={opacity}>
    <Circle cx={0} cy={0} r={nameSkyHalo}>
      <RadialGradient c={vec(0, 0)} r={nameSkyHalo}
        colors={['#e9f1ffdd', '#b8ccff66', '#a5bfff00']} positions={[0, 0.28, 1]} />
    </Circle>
    <Path path={glint} color="#e0eaff" opacity={0.8} />
    <Circle cx={0} cy={0} r={star.radius} color="#fff7dc" />
  </Group>;
}

/** name.treehouse sky only. No animation can block a native control or save. */
export function NameSky({ layout, clock, motionEnabled }: {
  layout: ReturnType<typeof getNameSkyLayout>; clock: SharedValue<number>; motionEnabled: boolean;
}) {
  const asteroidClock = useAmbientCycle(motionEnabled && layout.tracks.length > 0, motion.shootingStars, 'loop');
  return <Group>
    {layout.stars.map((star, index) =>
      <SkyStar key={index} star={star} clock={clock} motionEnabled={motionEnabled} />)}
    {motionEnabled && layout.tracks.map((track, index) =>
      <ShootingStar key={index} track={track} clock={asteroidClock} />)}
  </Group>;
}
