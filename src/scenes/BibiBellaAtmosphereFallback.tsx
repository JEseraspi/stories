import Animated, { useAnimatedProps, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, G, RadialGradient, Stop } from 'react-native-svg';

import { gardenFlies, gardenFly, gardenLight, gardenLights, gardenRipple, gardenRipples, gardenStars } from './bibiBellaEnvironment';

const AnimatedG = Animated.createAnimatedComponent(G);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedEllipse = Animated.createAnimatedComponent(Ellipse);
type Props = { clock: SharedValue<number>; enabled: boolean; sceneId: string };

function Lamp({ index, clock, enabled, sceneId }: Props & { index: number }) {
  const lamp = gardenLights[index]!;
  const animatedProps = useAnimatedProps(() => ({ opacity: gardenLight(clock.value, enabled, index, sceneId) }));
  return <AnimatedG animatedProps={animatedProps}><Circle cx={lamp.x} cy={lamp.y} r={lamp.r} fill="url(#story-lamp)" /></AnimatedG>;
}
function Fly({ index, clock, enabled, sceneId }: Props & { index: number }) {
  const animatedProps = useAnimatedProps(() => {
    const p = gardenFly(clock.value, enabled, index, sceneId);
    return { cx: p.x, cy: p.y, opacity: p.opacity };
  });
  return <>
    <AnimatedCircle animatedProps={animatedProps} r={14} fill="url(#story-fly)" />
    <AnimatedCircle animatedProps={animatedProps} r={2.5} fill="#fff6bc" />
  </>;
}
function Ripple({ index, clock, enabled }: Omit<Props, 'sceneId'> & { index: number }) {
  const ripple = gardenRipples[index]!;
  const animatedProps = useAnimatedProps(() => {
    const p = gardenRipple(clock.value, enabled, index);
    return { rx: ripple.width * p.scale, ry: 3 * p.scale, opacity: p.opacity };
  });
  return <AnimatedEllipse cx={ripple.x} cy={ripple.y} animatedProps={animatedProps}
    fill="none" stroke="#f5dcaa" strokeWidth={1.5} />;
}
function Star({ index, clock, enabled, sceneId }: Props & { index: number }) {
  const star = gardenStars[index]!;
  const animatedProps = useAnimatedProps(() => ({ opacity: gardenLight(clock.value, enabled, index + 4, sceneId) }));
  return <AnimatedG animatedProps={animatedProps}><Circle cx={star.x} cy={star.y} r={22} fill="url(#story-star)" /></AnimatedG>;
}

/** SVG/image recovery uses the same bounded source-space motion as native Skia. */
export function BibiBellaAtmosphereFallback({ width, height, ...props }: Props & { width: number; height: number }) {
  return <Svg width={width} height={height} viewBox="0 0 1672 940" aria-hidden focusable={false}>
    <Defs>
      <RadialGradient id="story-lamp"><Stop offset="0" stopColor="#fff3b5" stopOpacity={0.4} />
        <Stop offset="0.4" stopColor="#ffc452" stopOpacity={0.19} /><Stop offset="1" stopColor="#ffc452" stopOpacity={0} /></RadialGradient>
      <RadialGradient id="story-fly"><Stop offset="0" stopColor="#fffbc2" stopOpacity={0.63} />
        <Stop offset="0.3" stopColor="#ffe879" stopOpacity={0.21} /><Stop offset="1" stopColor="#ffe879" stopOpacity={0} /></RadialGradient>
      <RadialGradient id="story-star"><Stop offset="0" stopColor="#eaf5ff" stopOpacity={0.69} />
        <Stop offset="0.15" stopColor="#badfff" stopOpacity={0.19} /><Stop offset="1" stopColor="#badfff" stopOpacity={0} /></RadialGradient>
    </Defs>
    {gardenLights.map((_, index) => <Lamp key={`lamp${index}`} index={index} {...props} />)}
    {gardenRipples.map((_, index) => <Ripple key={`ripple${index}`} index={index} {...props} />)}
    {gardenFlies.slice(0, props.sceneId === 'goodnight-promise' ? 3 : 6).map((_, index) =>
      <Fly key={`fly${index}`} index={index} {...props} />)}
    {(props.sceneId === 'evening-path' || props.sceneId === 'goodnight-promise')
      && gardenStars.map((_, index) => <Star key={`star${index}`} index={index} {...props} />)}
  </Svg>;
}
