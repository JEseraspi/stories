import { Circle, Group, Image, RadialGradient, type SkImage, vec } from '@shopify/react-native-skia';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { getVisibleLanterns, homeEnvironment } from './homeEnvironmentConfig';
import { HomeClouds } from './HomeClouds';
import { lanternGlowOpacity } from './homeMotionMath';
import { HomeWater } from './HomeWater';
import { LanternGlow } from './LanternGlow';
import { lanternSwingAngle } from './lanternGlowMath';

type Clock = SharedValue<number>;

function BackgroundLanternGlow({ x, y, radius, phase, clock, motionEnabled }: {
  x: number; y: number; radius: number; phase: number; clock: Clock; motionEnabled: boolean;
}) {
  const opacity = useDerivedValue(() => lanternGlowOpacity(clock.value, phase, motionEnabled));
  const spread = useDerivedValue(() => radius * (0.8 + opacity.value * 0.2));
  return <Group opacity={opacity}>
    <Circle cx={x} cy={y} r={spread}>
      <RadialGradient c={vec(x, y)} r={spread}
        colors={['#fff2c9', '#ffd074a6', '#ffad4538', '#ffad4500']}
        positions={[0, 0.18, 0.5, 1]} />
    </Circle>
    <Circle cx={x} cy={y} r={2.4} color="#fff6d7" opacity={0.72} />
  </Group>;
}

function Lantern({ image, x, y, width, height, phase, clock, motionEnabled }: {
  image: SkImage | null; x: number; y: number; width: number; height: number; phase: number; clock: Clock;
  motionEnabled: boolean;
}) {
  const transform = useDerivedValue(() => [
    { rotate: lanternSwingAngle(clock.value, phase, 0.045, motionEnabled) },
  ]);
  return (
    <Group origin={vec(x + width / 2, y)} transform={transform}>
      <Image image={image} x={x} y={y} width={width} height={height} fit="fill" />
      {image !== null && <LanternGlow x={x} y={y} width={width} height={height}
        phase={phase} clock={clock} motionEnabled={motionEnabled} />}
    </Group>
  );
}

/** Drawn behind the characters and native controls, never a moving hit target. */
export function HomeEnvironment({ sceneryClock, waterClock, accentsClock, cloud, lantern, motionEnabled, visibleLeft, visibleRight }: {
  sceneryClock: Clock; waterClock: Clock; accentsClock: Clock;
  cloud: SkImage | null; lantern: SkImage | null; motionEnabled: boolean;
  visibleLeft: number; visibleRight: number;
}) {
  const config = homeEnvironment;
  return (
    <Group>
      <HomeClouds image={cloud} clock={sceneryClock} />
      {config.lights.map((light, index) => (
        <BackgroundLanternGlow key={index} {...light} phase={index * 0.173}
          clock={accentsClock} motionEnabled={motionEnabled} />
      ))}
      {motionEnabled && <HomeWater clock={waterClock} />}
      {getVisibleLanterns(visibleLeft, visibleRight).map(item => (
        <Lantern key={item.phase} image={lantern} {...item} clock={accentsClock}
          motionEnabled={motionEnabled} />
      ))}
    </Group>
  );
}
