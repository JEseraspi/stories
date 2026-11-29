/** Pure, worklet-safe motion curves; phase always runs from zero to one. */
export function blinkOpacity(phase: number) {
  'worklet';
  if (phase < 0.965) return 0;
  if (phase < 0.978) return Math.min(1, Math.max(0, (phase - 0.965) / 0.013));
  if (phase < 0.988) return 1;
  return Math.min(1, Math.max(0, (1 - phase) / 0.012));
}

export function periodicOffset(phase: number, offset: number) {
  'worklet';
  return Math.sin((phase + offset) * Math.PI * 2);
}

/** A slow candle-like bright/dim cycle, never a hard on/off flash. */
export function lanternGlowOpacity(phase: number, offset: number, enabled: boolean) {
  'worklet';
  if (!enabled) return 0.22;
  const glow = (periodicOffset(phase, offset) + 1) / 2;
  return 0.08 + glow * glow * 0.92;
}

