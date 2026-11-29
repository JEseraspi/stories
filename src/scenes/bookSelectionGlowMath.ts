import { buttonGlowPadding, buttonLightFrame, type ButtonLightSeed } from './buttonGlowMath';

/** Reuse the Play light envelope in the book's much smaller glow reserve. */
export function bookSelectionLightFrame(clock: number, seed: ButtonLightSeed, width: number, height: number,
  motionEnabled = true) {
  'worklet';
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return { x: 0, y: 0, opacity: 0 };
  }
  const anchorX = width * seed.x;
  const anchorY = height * seed.y;
  if (!motionEnabled || !Number.isFinite(clock)) return { x: anchorX, y: anchorY, opacity: 0 };
  const frame = buttonLightFrame(clock, seed, width, height);
  return {
    x: Math.max(-4, Math.min(width + 4, anchorX + (frame.x - buttonGlowPadding - anchorX) * 0.32 - seed.nx * 4)),
    y: Math.max(-4, Math.min(height + 4, anchorY + (frame.y - buttonGlowPadding - anchorY) * 0.32 - seed.ny * 4)),
    opacity: frame.opacity,
  };
}
