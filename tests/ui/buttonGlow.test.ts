import { expect, test } from '@jest/globals';

import { buttonBloomOpacity, buttonGlowPadding, buttonLightFrame, buttonLightSeeds } from '@/scenes/buttonGlowMath';

test('hover light fades away at the loop seam and every mote stays outside the readable button', () => {
  const width = 342;
  const height = 64;
  for (const seed of buttonLightSeeds) {
    const beginning = buttonLightFrame(1 - seed.phase, seed, width, height);
    const ending = buttonLightFrame(1 - seed.phase - 0.00001, seed, width, height);
    expect(beginning.opacity).toBeCloseTo(0);
    expect(ending.opacity).toBeLessThan(0.0001);
    for (let index = 0; index <= 100; index++) {
      const frame = buttonLightFrame(index / 100, seed, width, height);
      expect(frame.opacity).toBeGreaterThanOrEqual(0);
      expect(frame.opacity).toBeLessThanOrEqual(0.86);
      const x = frame.x - buttonGlowPadding;
      const y = frame.y - buttonGlowPadding;
      expect(x < 0 || x > width || y < 0 || y > height).toBe(true);
      // Include the seven-unit halo so edges are fully contained in the canvas.
      expect(frame.x - 7).toBeGreaterThan(0);
      expect(frame.y - 7).toBeGreaterThan(0);
      expect(frame.x + 7).toBeLessThan(width + buttonGlowPadding * 2);
      expect(frame.y + 7).toBeLessThan(height + buttonGlowPadding * 2);
    }
  }
});

test('four-second bloom varies smoothly without switching off or flashing at its seam', () => {
  expect(buttonBloomOpacity(0)).toBeCloseTo(buttonBloomOpacity(1));
  expect(buttonBloomOpacity(0.5)).toBeCloseTo(1);
  for (let index = 0; index <= 100; index++) {
    expect(buttonBloomOpacity(index / 100)).toBeGreaterThanOrEqual(0.72);
    expect(buttonBloomOpacity(index / 100)).toBeLessThanOrEqual(1);
  }
});
