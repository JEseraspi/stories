import { Circle, Group, Oval, RadialGradient, vec } from '@shopify/react-native-skia';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { gardenFlies, gardenFly, gardenLight, gardenLights, gardenRipple, gardenRipples, gardenStars } from './bibiBellaEnvironment';

type Props = { clock: SharedValue<number>; enabled: boolean; sceneId: string };

function Lamp({ index, clock, enabled, sceneId }: Props & { index: number }) {
  const lamp = gardenLights[index]!;
  const opacity = useDerivedValue(() => gardenLight(clock.value, enabled, index, sceneId));
  return <Group opacity={opacity}><Circle cx={lamp.x} cy={lamp.y} r={lamp.r}>
    <RadialGradient c={vec(lamp.x, lamp.y)} r={lamp.r}
      colors={['#fff3b566', '#ffc45230', '#ffc45200']} positions={[0, 0.4, 1]} />
  </Circle></Group>;
}

function Fly({ index, clock, enabled, sceneId }: Props & { index: number }) {
  const transform = useDerivedValue(() => {
    const p = gardenFly(clock.value, enabled, index, sceneId);
    return [{ translateX: p.x }, { translateY: p.y }];
  });
  const opacity = useDerivedValue(() => gardenFly(clock.value, enabled, index, sceneId).opacity);
  return <Group transform={transform} opacity={opacity}>
    <Circle cx={0} cy={0} r={14}><RadialGradient c={vec(0, 0)} r={14}
      colors={['#fffbc2a0', '#ffe87935', '#ffe87900']} positions={[0, 0.3, 1]} /></Circle>
    <Circle cx={0} cy={0} r={2.5} color="#fff6bc" />
  </Group>;
}

function Ripple({ index, clock, enabled }: Omit<Props, 'sceneId'> & { index: number }) {
  const ripple = gardenRipples[index]!;
  const transform = useDerivedValue(() => [{ translateX: ripple.x }, { translateY: ripple.y },
    { scale: gardenRipple(clock.value, enabled, index).scale }]);
  const opacity = useDerivedValue(() => gardenRipple(clock.value, enabled, index).opacity);
  return <Group transform={transform} opacity={opacity}>
    <Oval x={-ripple.width} y={-3} width={ripple.width * 2} height={6}
      color="#f5dcaa" style="stroke" strokeWidth={1.5} />
  </Group>;
}

function Star({ index, clock, enabled, sceneId }: Props & { index: number }) {
  const star = gardenStars[index]!;
  const opacity = useDerivedValue(() => gardenLight(clock.value, enabled, index + 4, sceneId));
  return <Group opacity={opacity}><Circle cx={star.x} cy={star.y} r={22}>
    <RadialGradient c={vec(star.x, star.y)} r={22}
      colors={['#eaf5ffb0', '#badfff30', '#badfff00']} positions={[0, 0.15, 1]} />
  </Circle></Group>;
}

/** Source-space overlays follow the painted plate's exact cover/camera mapping. */
export function BibiBellaAtmosphere(props: Props) {
  return <>
    {gardenLights.map((_, index) => <Lamp key={`lamp${index}`} index={index} {...props} />)}
    {gardenRipples.map((_, index) => <Ripple key={`ripple${index}`} index={index} {...props} />)}
    {gardenFlies.slice(0, props.sceneId === 'goodnight-promise' ? 3 : 6).map((_, index) =>
      <Fly key={`fly${index}`} index={index} {...props} />)}
    {(props.sceneId === 'evening-path' || props.sceneId === 'goodnight-promise')
      && gardenStars.map((_, index) => <Star key={`star${index}`} index={index} {...props} />)}
  </>;
}
