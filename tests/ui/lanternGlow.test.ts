import { expect, test } from '@jest/globals';

import { lanternSwingAngle, sampleLanternGlow } from '@/scenes/lanternGlowMath';

const offsets = [0, 0.1, 0.15, 0.25, 0.55, 0.58, 0.8];

test('hanging lanterns retain a subtle warm glow with bounded local spread', () => {
  for (const offset of offsets) {
    const frames = Array.from({ length: 1001 }, (_, i) => sampleLanternGlow(i / 1000, offset, true));
    const opacities = frames.map(frame => frame.opacity);
    const radii = frames.map(frame => frame.radiusScale);
    expect(Math.min(...opacities)).toBeGreaterThanOrEqual(0.18 - 1e-12);
    expect(Math.max(...opacities)).toBeLessThanOrEqual(0.3);
    expect(Math.max(...opacities) - Math.min(...opacities)).toBeCloseTo(0.12);
    expect(Math.min(...radii)).toBeGreaterThanOrEqual(0.6);
    expect(Math.max(...radii)).toBeLessThanOrEqual(0.64);
  }
});

test('glow brightness and spread ease continuously through each loop boundary', () => {
  for (const offset of offsets) {
    const first = sampleLanternGlow(0, offset, true);
    const last = sampleLanternGlow(1, offset, true);
    expect(last.opacity).toBeCloseTo(first.opacity, 12);
    expect(last.radiusScale).toBeCloseTo(first.radiusScale, 12);
    let previous = sampleLanternGlow(-0.001, offset, true);
    for (let step = 0; step <= 1001; step++) {
      const frame = sampleLanternGlow(step / 1000, offset, true);
      expect(Math.abs(frame.opacity - previous.opacity)).toBeLessThan(0.0004);
      expect(Math.abs(frame.radiusScale - previous.radiusScale)).toBeLessThan(0.00013);
      previous = frame;
    }
  }
});

test('authored lantern phase offsets stagger the glow without extra clocks', () => {
  // Name's opposite corners and Home's opposite corners should not pulse together.
  expect(sampleLanternGlow(0, 0.1, true).opacity)
    .not.toBeCloseTo(sampleLanternGlow(0, 0.58, true).opacity);
  expect(sampleLanternGlow(0, 0, true).opacity)
    .not.toBeCloseTo(sampleLanternGlow(0, 0.25, true).opacity);
  expect(sampleLanternGlow(0.25, 0, true))
    .toEqual(sampleLanternGlow(0, 0.25, true));
});

test('motion off keeps glow steady and both lantern swings still for any incoming clock', () => {
  for (const offset of offsets) {
    for (const phase of [0, 0.17, 0.5, 0.91, 1]) {
      expect(sampleLanternGlow(phase, offset, false))
        .toEqual({ opacity: 0.24, radiusScale: 0.62 });
      expect(lanternSwingAngle(phase, offset, 0.12, false)).toBe(0);
      expect(lanternSwingAngle(phase, offset, 0.045, false)).toBe(0);
    }
  }
});
