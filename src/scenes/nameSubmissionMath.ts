/** Worklet-safe one-shot feedback. Progress is linear from zero to one. */
export function nameSubmissionNod(progress: number) {
  'worklet';
  const phase = Math.max(0, Math.min(1, progress / 0.85));
  return Math.sin(phase * Math.PI);
}

export function nameSubmissionStarFrame(progress: number, index: number) {
  'worklet';
  const start = index * 0.06;
  const local = Math.max(0, Math.min(1, (progress - start) / (1 - start)));
  const travel = 1 - (1 - local) * (1 - local);
  return {
    x: (index - 1) * (5 + 68 * travel),
    y: -10 - (62 + index * 9) * travel,
    opacity: local <= 0 || local >= 1 ? 0 : Math.sin(local * Math.PI) * 0.9,
    scale: 0.65 + travel * 0.35,
    rotation: (index - 1) * local * 0.3,
  };
}
