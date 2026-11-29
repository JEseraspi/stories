/** Logical layout units; all parts of the trail share this ground baseline. */
export const loadingFoxTrackHeight = 116;
export const loadingFoxTrackGround = 98;
export const loadingFoxTrackTufts = 22;

export function clampLoadingProgress(progress: number) {
  'worklet';
  return Number.isFinite(progress) ? Math.max(0, Math.min(1, progress)) : 0;
}

export function loadingFoxTrackLayout(width: number) {
  'worklet';
  const safeWidth = Number.isFinite(width) ? Math.max(0, width) : 0;
  const runnerSize = Math.min(130, safeWidth * 0.4);
  return {
    width: safeWidth,
    runnerSize,
    runnerTop: loadingFoxTrackGround - runnerSize * 183 / 320,
  };
}

/** Elapsed 0 → 1 corresponds to remaining 100% → 0% and right → left travel. */
export function loadingFoxTrackPose(progress: number, width: number, runnerSize: number, motionEnabled: boolean) {
  'worklet';
  const elapsed = clampLoadingProgress(progress);
  const x = motionEnabled ? width - runnerSize - width * elapsed : 0;
  return {
    x,
    tailX: x + runnerSize * 0.96,
    remaining: Math.round((1 - elapsed) * 100),
  };
}

/** A tuft starts only when the runner's trailing tail has passed its position. */
export function loadingFoxGrassGrowth(progress: number, position: number,
  width: number, runnerSize: number, motionEnabled: boolean) {
  'worklet';
  if (!motionEnabled) return 1;
  const elapsed = clampLoadingProgress(progress);
  const safeWidth = Math.max(1, width);
  const crossing = clampLoadingProgress((width - runnerSize * 0.04 - position) / safeWidth);
  // Leftmost tufts have a shorter final growing interval so the whole trail is
  // established at 0% remaining without sprouting ahead of the fox.
  const interval = Math.min(0.11, Math.max(0.001, 1 - crossing));
  const t = clampLoadingProgress((elapsed - crossing) / interval);
  return t * t * (3 - 2 * t);
}
