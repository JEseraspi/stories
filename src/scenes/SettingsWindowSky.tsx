import { Circle, Group, Path, RadialGradient, vec } from '@shopify/react-native-skia';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { ShootingStar } from './HomeShootingStars';
import { motion } from './motion';
import {
  sampleSettingsWindowStar, type SettingsWindowSkyLayout, type SettingsWindowSkyStar,
} from './settingsWindowSkyMath';
import { useAmbientCycle } from './useAmbientCycle';

const glint = 'M0 -4 Q0.45 -0.45 4 0 Q0.45 0.45 0 4 Q-0.45 0.45 -4 0 Q-0.45 -0.45 0 -4 Z';

function WindowStar({ star, clock, motionEnabled }: {
  star: SettingsWindowSkyStar; clock: SharedValue<number>; motionEnabled: boolean;
}) {
  const opacity = useDerivedValue(() => sampleSettingsWindowStar(clock.value, star.phase, motionEnabled));
  // Fine arms stay inside the same authored halo envelope as the gradient.
  // The painted star remains fixed; only its added light brightens and dims.
  const glintScale = Math.min(1, star.haloRadius / 4);
  return <Group transform={[{ translateX: star.x }, { translateY: star.y }]} opacity={opacity}>
    <Circle cx={0} cy={0} r={star.haloRadius}>
      <RadialGradient c={vec(0, 0)} r={star.haloRadius}
        colors={['#e8f3ffc4', '#b3d4ff54', '#9ac3ff00']} positions={[0, 0.25, 1]} />
    </Circle>
    <Group transform={[{ scale: glintScale }]}>
      <Path path={glint} color="#e2edff" opacity={0.58} />
    </Group>
    <Circle cx={0} cy={0} r={star.radius} color="#f1f5ff" opacity={0.76} />
  </Group>;
}

/** settings.moonlit-room window accents, already in source-image pixels.
 * Layout owns complete halo/trail containment; the room owns its one canvas. */
export function SettingsWindowSky({ layout, motionEnabled }: {
  layout: SettingsWindowSkyLayout; motionEnabled: boolean;
}) {
  const twinkling = motionEnabled && layout.stars.length > 0;
  const shooting = motionEnabled && layout.tracks.length > 0;
  const twinkleClock = useAmbientCycle(twinkling, motion.fireflies, 'loop');
  const shootingClock = useAmbientCycle(shooting, motion.shootingStars, 'loop');

  return <Group>
    {layout.stars.map((star, index) => <WindowStar key={index} star={star} clock={twinkleClock}
      motionEnabled={twinkling} />)}
    {shooting && layout.tracks.map((track, index) => <ShootingStar key={index}
      track={track} clock={shootingClock} />)}
  </Group>;
}
