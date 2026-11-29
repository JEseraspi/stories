import { expect, test } from '@jest/globals';

import type { SceneRect } from '@/layout/homeComposition';
import { getNameBackgroundTransform, getNameComposition } from '@/layout/nameComposition';
import { getShootingStarFrame } from '@/scenes/homeShootingStarConfig';
import { getNameSkyLayout, nameSkyArtwork, nameSkyHalo, nameStarGlow } from '@/scenes/nameSkyMath';

function scene(width: number, height: number, bottomInset: number, protectedBrand?: SceneRect) {
  const composition = getNameComposition(width, height, bottomInset);
  const plate = getNameBackgroundTransform(width, height);
  const brand = protectedBrand ?? { x: width * 0.52 / 2 - 105,
    y: 14, width: 210, height: 170 };
  return { ...composition, plate, protectedBrand: brand,
    sky: getNameSkyLayout({ width, height, plate, sceneryTop: brand.y + brand.height,
      protectedBrand: brand,
      sceneryWidth: composition.sceneryWidth, baseline: composition.baseline }) };
}

function contains(rect: SceneRect, x: number, y: number, radius: number) {
  const epsilon = 1e-6;
  return x - radius >= rect.x - epsilon && y - radius >= rect.y - epsilon
    && x + radius <= rect.x + rect.width + epsilon
    && y + radius <= rect.y + rect.height + epsilon;
}

function overlaps(a: SceneRect, b: SceneRect) {
  return a.x < b.x + b.width && a.x + a.width > b.x
    && a.y < b.y + b.height && a.y + a.height > b.y;
}

test.each([
  [720, 320, 34], [844, 390, 34], [932, 430, 34],
  [900, 480, 56], [1024, 768, 56], [1280, 900, 56],
] as const)('complete star glows and asteroid trails stay in painted sky at %dx%d',
  (width, height, bottomInset) => {
    const { sky, plate, protectedBrand, sceneryWidth, lanterns, baseline } = scene(width, height, bottomInset);
    const artwork = nameSkyArtwork;
    for (const rect of sky.regions) {
      // Protect measured live text rather than discarding a full-width band.
      expect(overlaps(rect, { x: protectedBrand.x - 10, y: protectedBrand.y - 10,
        width: protectedBrand.width + 20, height: protectedBrand.height + 20 })).toBe(false);
      expect(rect.x).toBeGreaterThanOrEqual(0);
      expect(rect.x + rect.width).toBeLessThanOrEqual(sceneryWidth);
      expect(rect.y).toBeGreaterThanOrEqual(0);
      expect(rect.y + rect.height).toBeLessThanOrEqual(Math.min(height, baseline - 200));
      for (const corner of [[rect.x, rect.y], [rect.x + rect.width, rect.y + rect.height]]) {
        expect(contains(artwork, (corner[0]! - plate.x) / plate.scale,
          (corner[1]! - plate.y) / plate.scale, 0)).toBe(true);
      }
      for (const lamp of lanterns) {
        expect(overlaps(rect, lamp)).toBe(false);
      }
    }
    for (const star of sky.stars) {
      expect(sky.regions.some(rect => contains(rect, star.x, star.y, nameSkyHalo))).toBe(true);
    }
    for (const track of sky.tracks) {
      const dx = track.end.x - track.start.x, dy = track.end.y - track.start.y;
      const distance = Math.hypot(dx, dy);
      expect(distance).toBeGreaterThan(0);
      for (let step = 0; step <= 100; step++) {
        const frame = getShootingStarFrame(step / 100, track.startsAt, track.duration);
        if (frame.opacity === 0) continue;
        const x = track.start.x + dx * frame.progress, y = track.start.y + dy * frame.progress;
        const tailX = x - dx / distance * track.tailLength * frame.trailScale;
        const tailY = y - dy / distance * track.tailLength * frame.trailScale;
        expect(sky.regions.some(rect => contains(rect, x, y, 7)
          && contains(rect, tailX, tailY, 3))).toBe(true);
      }
    }
  });

test('a normal phone retains visible twinkles and a complete flyby beside the measured brand', () => {
  for (const view of [scene(1280, 900, 34, { x: 225, y: 14, width: 210, height: 170 }),
    scene(1024, 768, 34)]) {
    expect(view.sky.stars.length).toBeGreaterThan(0);
    expect(view.sky.tracks.length).toBeGreaterThan(0);
    for (const track of view.sky.tracks) {
      expect(getShootingStarFrame(0, track.startsAt, track.duration).opacity).toBe(0);
      expect(getShootingStarFrame(1, track.startsAt, track.duration).opacity).toBe(0);
      expect(getShootingStarFrame(track.startsAt + track.duration / 2,
        track.startsAt, track.duration).opacity).toBeCloseTo(0.92);
    }
    expect(view.sky.tracks.every(track => getShootingStarFrame(0.5,
      track.startsAt, track.duration).opacity === 0)).toBe(true);
  }
});

test('a narrower measured brand exposes additional painted sky without crossing the live text', () => {
  const narrowBrand = { x: 225, y: 14, width: 160, height: 170 };
  const view = scene(1280, 900, 34, narrowBrand);
  expect(view.sky.regions.some(rect => rect.y < narrowBrand.y + narrowBrand.height)).toBe(true);
  expect(view.sky.regions.every(rect => !overlaps(rect, narrowBrand))).toBe(true);
});

test.each([[0, 0, 0], [320, 140, 34], [150, 100, 34]] as const)(
  'crowded or completely cropped %dx%d layouts omit accents instead of crossing the form',
  (width, height, bottomInset) => {
    expect(scene(width, height, bottomInset).sky).toEqual({ regions: [], stars: [], tracks: [] });
  },
);

test('a brand that fills the available sky suppresses accents instead of drawing over it', () => {
  const view = scene(1280, 900, 34, { x: 0, y: 0, width: 1280, height: 900 });
  expect(view.sky).toEqual({ regions: [], stars: [], tracks: [] });
});

test('star glow is bounded, staggered, smooth through the seam, and static with motion off', () => {
  const offsets = scene(1280, 900, 34).sky.stars.map(star => star.phase);
  expect(new Set(offsets.map(offset => nameStarGlow(0.1, offset, true))).size).toBeGreaterThan(1);
  for (const offset of offsets) {
    let previous = nameStarGlow(0, offset, true);
    for (let step = 0; step <= 1000; step++) {
      const glow = nameStarGlow(step / 1000, offset, true);
      expect(glow).toBeGreaterThanOrEqual(0.1);
      expect(glow).toBeLessThanOrEqual(1);
      expect(Math.abs(glow - previous)).toBeLessThan(0.02);
      expect(nameStarGlow(step / 1000, offset, false)).toBe(0.44);
      previous = glow;
    }
    expect(nameStarGlow(0, offset, true)).toBeCloseTo(nameStarGlow(1, offset, true));
    expect(nameStarGlow(0, offset, true)).toBeCloseTo(nameStarGlow(0.5, offset, true));
  }
});
