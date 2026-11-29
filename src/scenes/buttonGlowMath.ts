/** Extra canvas space keeps the soft bloom and outward light motes intact. */
export const buttonGlowPadding = 40;

export const buttonLightSeeds = [
  { x: 0.12, y: 0, nx: -0.2, ny: -1, phase: 0.02, radius: 1.8, sparkle: true },
  { x: 0.39, y: 0, nx: 0.1, ny: -1, phase: 0.46, radius: 1.2, sparkle: false },
  { x: 0.69, y: 0, nx: 0.15, ny: -1, phase: 0.74, radius: 1.5, sparkle: true },
  { x: 0.9, y: 0, nx: 0.3, ny: -1, phase: 0.26, radius: 1.4, sparkle: false },
  { x: 0, y: 0.3, nx: -1, ny: -0.3, phase: 0.66, radius: 1.7, sparkle: true },
  { x: 0, y: 0.72, nx: -1, ny: -0.1, phase: 0.32, radius: 1.2, sparkle: false },
  { x: 1, y: 0.3, nx: 1, ny: -0.3, phase: 0.12, radius: 1.8, sparkle: true },
  { x: 1, y: 0.73, nx: 1, ny: -0.2, phase: 0.58, radius: 1.2, sparkle: false },
  { x: 0.25, y: 1, nx: -0.2, ny: 0.6, phase: 0.86, radius: 1.3, sparkle: false },
  { x: 0.78, y: 1, nx: 0.15, ny: 0.6, phase: 0.4, radius: 1.7, sparkle: true },
] as const;

export type ButtonLightSeed = typeof buttonLightSeeds[number];

/** Motes begin outside the control, drift outward, and disappear before reset. */
export function buttonLightFrame(clock: number, seed: ButtonLightSeed, width: number, height: number) {
  'worklet';
  const progress = ((clock + seed.phase) % 1 + 1) % 1;
  const distance = 3 + progress * 23;
  const drift = Math.sin(progress * Math.PI) * 2;
  const envelope = Math.min(1, progress / 0.16, (1 - progress) / 0.35);
  return {
    x: buttonGlowPadding + width * seed.x + seed.nx * distance - seed.ny * drift,
    y: buttonGlowPadding + height * seed.y + seed.ny * distance + seed.nx * drift,
    opacity: Math.max(0, envelope) * 0.86,
  };
}

export function buttonBloomOpacity(clock: number) {
  'worklet';
  return 0.72 + (1 - Math.cos(clock * Math.PI * 2)) * 0.14;
}
