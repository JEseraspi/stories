import { expect, test } from '@jest/globals';

import { bookSelectionLightFrame } from '@/scenes/bookSelectionGlowMath';
import { buttonLightFrame, buttonLightSeeds } from '@/scenes/buttonGlowMath';

test.each([[60, 110], [100, 132], [300, 400]])(
  'selection motes retain Play opacity and stay inside the existing glow reserve at %i by %i', (width, height) => {
    for (const seed of buttonLightSeeds) {
      for (let index = -100; index <= 200; index++) {
        const clock = index / 100;
        const frame = bookSelectionLightFrame(clock, seed, width, height);
        expect(frame.x).toBeGreaterThanOrEqual(-4);
        expect(frame.x).toBeLessThanOrEqual(width + 4);
        expect(frame.y).toBeGreaterThanOrEqual(-4);
        expect(frame.y).toBeLessThanOrEqual(height + 4);
        expect(frame.opacity).toBeGreaterThanOrEqual(0);
        expect(frame.opacity).toBeLessThanOrEqual(0.86);
        expect(frame.opacity).toBe(buttonLightFrame(clock, seed, width, height).opacity);
        // Include the five-point halo when checking the existing nine-point reserve.
        expect(frame.x - 5).toBeGreaterThanOrEqual(-9);
        expect(frame.x + 5).toBeLessThanOrEqual(width + 9);
        expect(frame.y - 5).toBeGreaterThanOrEqual(-9);
        expect(frame.y + 5).toBeLessThanOrEqual(height + 9);
      }
    }
  },
);

test('each light begins inside its cover edge and drifts outward before fading at the reset', () => {
  const width = 220, height = 310;
  for (const seed of buttonLightSeeds) {
    const start = bookSelectionLightFrame(0.01 - seed.phase, seed, width, height);
    const outward = bookSelectionLightFrame(0.9 - seed.phase, seed, width, height);
    const normalDistance = (frame: { x: number; y: number }) =>
      (frame.x - width * seed.x) * seed.nx + (frame.y - height * seed.y) * seed.ny;
    expect(normalDistance(start)).toBeLessThan(0);
    expect(normalDistance(outward)).toBeGreaterThan(0);
    expect(bookSelectionLightFrame(1 - seed.phase, seed, width, height).opacity).toBeCloseTo(0);
    expect(bookSelectionLightFrame(1 - seed.phase - 0.00001, seed, width, height).opacity).toBeLessThan(0.0001);
    for (const phase of [0, 0.14, 0.5, 0.83]) {
      const frame = bookSelectionLightFrame(phase, seed, width, height);
      const nextCycle = bookSelectionLightFrame(phase + 1, seed, width, height);
      expect(nextCycle.x).toBeCloseTo(frame.x);
      expect(nextCycle.y).toBeCloseTo(frame.y);
      expect(nextCycle.opacity).toBeCloseTo(frame.opacity);
    }
  }
});

test('motion off removes moving lights regardless of the previous clock phase', () => {
  for (const seed of buttonLightSeeds) {
    for (const phase of [0, 0.14, 0.5, 0.83, 1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(bookSelectionLightFrame(phase, seed, 220, 310, false))
        .toEqual({ x: 220 * seed.x, y: 310 * seed.y, opacity: 0 });
    }
  }
});

test('invalid sizes and clocks never create nonfinite or unbounded light styles', () => {
  const seed = buttonLightSeeds[0];
  for (const invalid of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
    expect(bookSelectionLightFrame(0.5, seed, invalid, 310)).toEqual({ x: 0, y: 0, opacity: 0 });
    expect(bookSelectionLightFrame(0.5, seed, 220, invalid)).toEqual({ x: 0, y: 0, opacity: 0 });
  }
  expect(bookSelectionLightFrame(Number.NaN, seed, 220, 310))
    .toEqual({ x: 220 * seed.x, y: 310 * seed.y, opacity: 0 });
});
