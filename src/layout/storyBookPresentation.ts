/** Dimensions describe the scenery inside a fixed native book control frame. */
export function getStoryBookGeometry(width: number, height: number) {
  const frameWidth = Number.isFinite(width) ? Math.max(0, width) : 0;
  const frameHeight = Number.isFinite(height) ? Math.max(0, height) : 0;
  const inset = Math.min(8, frameWidth * 0.07);
  // Reserve float, edge light and rocking headroom inside the fixed hit frame.
  // The bottom stays on the same baseline as the former, shorter hover.
  const volumeTop = Math.min(26, frameHeight * 0.13);
  const maxLift = Math.max(0, Math.min(10, frameWidth * 0.05, volumeTop - 12));
  const volumeWidth = Math.max(0, frameWidth - inset * 2);
  const volumeHeight = Math.max(0, frameHeight - volumeTop - 12);
  const pageDepth = Math.min(volumeWidth * 0.2, Math.max(0, Math.min(14, Math.max(8, frameWidth * 0.045))));
  const bottomDepth = Math.min(volumeHeight * 0.1, Math.max(0, Math.min(14, frameHeight * 0.035)));
  return {
    frameWidth, frameHeight, inset, volumeTop, maxLift, volumeWidth, volumeHeight, pageDepth, bottomDepth,
    frontWidth: Math.max(0, volumeWidth - pageDepth),
    frontHeight: Math.max(0, volumeHeight - bottomDepth),
    spineWidth: Math.min(volumeWidth * 0.25, Math.max(0, Math.min(52, frameWidth * 0.18))),
  };
}

/** A shared cycle gives each binding its own gentle hover, rocking and edge light. */
export function sampleStoryBookMotion(cycle: number, phase: number, motionEnabled: boolean, maxLift = 10) {
  'worklet';
  const angle = (cycle + phase) * Math.PI * 2;
  const wave = motionEnabled ? (Math.sin(angle) + 1) / 2 : 0;
  const lightWave = motionEnabled ? (Math.sin(angle + 0.9) + 1) / 2 : 0;
  const sheenProgress = motionEnabled ? ((cycle + phase) % 1 + 1) % 1 : 0;
  return {
    lift: motionEnabled ? -wave * maxLift : 0,
    roll: -1.5 + (motionEnabled ? Math.sin(angle + 0.7) * 0.8 : 0),
    yaw: -12 + (motionEnabled ? Math.sin(angle + 1.1) * 1.6 : 0),
    pitch: 2 + (motionEnabled ? Math.sin(angle + 0.4) * 1.5 : 0),
    shadowOpacity: 0.48 - wave * 0.14,
    shadowScale: 1 - wave * 0.12,
    auraOpacity: motionEnabled ? 0.24 + lightWave * 0.22 : 0.18,
    auraScale: motionEnabled ? 1 + lightWave * 0.025 : 1,
    pageGlowOpacity: motionEnabled ? 0.1 + lightWave * 0.2 : 0.1,
    ribbonRoll: motionEnabled ? Math.sin(angle + 0.5) * 3 : 0,
    sheenProgress,
    // Fade at either end so the offscreen highlight resets without a visible jump.
    sheenOpacity: motionEnabled ? Math.sin(sheenProgress * Math.PI) ** 2 * 0.7 : 0,
  };
}

