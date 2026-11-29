export type ShootingStarTrack = {
  start: { x: number; y: number };
  end: { x: number; y: number };
  tailLength: number;
  startsAt: number;
  duration: number;
};

/** Screen-space sky band stays in the landscape scenery pane, even when the
 * background plate is cropped. All values are logical units. */
export function getShootingStarLayout(width: number, height: number) {
  const skyWidth = width * 0.54;
  const skyHeight = Math.min(height * 0.19, 160);
  const tailLength = Math.min(72, skyWidth * 0.1);
  const tracks: readonly ShootingStarTrack[] = [
    {
      start: { x: skyWidth * 0.88, y: skyHeight * 0.23 },
      end: { x: skyWidth * 0.69, y: skyHeight * 0.65 },
      tailLength, startsAt: 0.12, duration: 0.18,
    },
    {
      start: { x: skyWidth * 0.56, y: skyHeight * 0.2 },
      end: { x: skyWidth * 0.3, y: skyHeight * 0.48 },
      tailLength: tailLength * 0.8, startsAt: 0.63, duration: 0.17,
    },
  ];
  return { clip: { x: 0, y: 0, width: skyWidth, height: skyHeight }, tracks };
}

/** Worklet-only presentation math. Flybys fade out before either loop seam. */
export function getShootingStarFrame(phase: number, startsAt: number, duration: number) {
  'worklet';
  const progress = Math.min(1, Math.max(0, (phase - startsAt) / duration));
  const entering = Math.min(1, progress / 0.18);
  const leaving = Math.min(1, (1 - progress) / 0.28);
  const easeIn = entering * entering * (3 - 2 * entering);
  const easeOut = leaving * leaving * (3 - 2 * leaving);
  return {
    progress,
    opacity: easeIn * easeOut * 0.92,
    trailScale: 0.45 + Math.sin(progress * Math.PI) * 0.55,
  };
}
