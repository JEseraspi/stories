import { periodicOffset } from './homeMotionMath';

/** Hanging stars share the existing eight-second ambience clock. The narrow
 * range keeps them warm throughout the cycle, with no candle-like flashes. */
export function sampleLanternGlow(phase: number, offset: number, motionEnabled: boolean) {
  'worklet';
  const wave = motionEnabled ? periodicOffset(phase, offset) : 0;
  return { opacity: 0.24 + wave * 0.06, radiusScale: 0.62 + wave * 0.02 };
}

/** A disabled renderer must stay still even before its shared clock resets. */
export function lanternSwingAngle(phase: number, offset: number, amplitude: number,
  motionEnabled: boolean) {
  'worklet';
  return motionEnabled ? periodicOffset(phase, offset) * amplitude : 0;
}
