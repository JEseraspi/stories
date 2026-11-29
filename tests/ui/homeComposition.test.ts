import { expect, test } from '@jest/globals';

import { getHomeComposition, getValleyTransform } from '@/layout/homeComposition';
import { getVisibleLanterns } from '@/scenes/homeEnvironmentConfig';
import type { SceneRect } from '@/layout/homeComposition';
import { maxFireflyCount, sampleFirefly } from '@/scenes/fireflyMath';
import { getHomeFireflyLayout, homeFireflyFaces } from '@/scenes/homeFireflyLayout';

test.each([[720, 320], [844, 390], [1180, 820], [1024, 768], [900, 480]])(
  'the valley covers %dx%d without uncovered edges', (width, height) => {
    const cover = getValleyTransform(width, height);
    expect(cover.x).toBeLessThanOrEqual(0);
    expect(cover.y).toBeLessThanOrEqual(0);
    expect(cover.x + cover.artWidth * cover.scale).toBeGreaterThanOrEqual(width);
    expect(cover.y + cover.artHeight * cover.scale).toBeGreaterThanOrEqual(height);
  },
);

test('wide compositions keep both companions left of the native menu', () => {
  const { fox, owl } = getHomeComposition(1024, 768, 34);
  expect(fox.x + fox.width).toBeLessThan(1024 * 0.56);
  expect(owl.x + owl.width).toBeLessThan(1024 * 0.56);
  expect(fox.y + fox.height * 0.92).toBe(owl.y + owl.height * 0.92);
});

test.each([[720, 320], [844, 390], [1024, 768], [1280, 900]])(
  'hanging lanterns stay visible in the %dx%d crop', (width, height) => {
    const cover = getValleyTransform(width, height);
    const left = -cover.x / cover.scale;
    const right = (width - cover.x) / cover.scale;
    const lanterns = getVisibleLanterns(left, right);
    expect(lanterns.length).toBeGreaterThanOrEqual(2);
    for (const lantern of lanterns) {
      expect(lantern.x * cover.scale + cover.x).toBeGreaterThanOrEqual(0);
      expect((lantern.x + lantern.width) * cover.scale + cover.x).toBeLessThanOrEqual(width);
    }
  },
);
const measuredHomeScenes = [
  {
    width: 844, height: 390,
    protectedAreas: [
      { x: 55, y: 50, width: 280, height: 170 },
      { x: 90, y: 234, width: 210, height: 48 },
      { x: 22, y: 330, width: 346, height: 68 },
      { x: 22, y: 412, width: 346, height: 68 },
      { x: 22, y: 494, width: 346, height: 68 },
    ],
  },
  {
    width: 600, height: 360,
    protectedAreas: [{ x: 342, y: 0, width: 236, height: 360 }],
  },
  {
    width: 1280, height: 900,
    protectedAreas: [
      { x: 826, y: 146, width: 360, height: 200 },
      { x: 806, y: 370, width: 404, height: 68 },
      { x: 806, y: 452, width: 404, height: 68 },
      { x: 806, y: 534, width: 404, height: 68 },
    ],
  },
];

function distanceFromHomeRect(x: number, y: number, rect: SceneRect) {
  return Math.hypot(
    x - Math.max(rect.x, Math.min(x, rect.x + rect.width)),
    y - Math.max(rect.y, Math.min(y, rect.y + rect.height)),
  );
}

test.each(measuredHomeScenes)(
  'scattered Home light paths and halos avoid measured controls at $width x $height', scene => {
    const { width, height, protectedAreas } = scene;
    const layout = getHomeFireflyLayout(width, height, protectedAreas, 34);
    const actors = getHomeComposition(width, height, 34);
    const faces = [
      { actor: actors.fox, face: homeFireflyFaces.fox },
      { actor: actors.owl, face: homeFireflyFaces.owl },
    ].map(({ actor, face }) => ({
      x: actor.x + actor.width * face.x, y: actor.y + actor.height * face.y,
      width: actor.width * face.width, height: actor.height * face.height,
    }));
    expect(layout.clip).toEqual({ x: 0, y: 0, width: width * 0.54, height });
    expect(layout.flies.length).toBeGreaterThan(8);
    expect(layout.flies.length).toBeLessThanOrEqual(maxFireflyCount);
    for (const fly of layout.flies) {
      for (let step = 0; step <= 100; step++) {
        const frame = sampleFirefly(fly, step / 100, true);
        expect(frame.x - fly.haloRadius).toBeGreaterThanOrEqual(-0.00001);
        expect(frame.x + fly.haloRadius).toBeLessThanOrEqual(layout.clip.width + 0.00001);
        expect(frame.y - fly.haloRadius).toBeGreaterThanOrEqual(-0.00001);
        expect(frame.y + fly.haloRadius).toBeLessThanOrEqual(height + 0.00001);
        for (const rect of [...protectedAreas, ...faces]) {
          expect(distanceFromHomeRect(frame.x, frame.y, rect)).toBeGreaterThanOrEqual(fly.haloRadius - 0.00001);
        }
        expect(frame.opacity).toBeGreaterThan(0);
        expect(frame.opacity).toBeLessThanOrEqual(fly.opacity + 0.00001);
      }
    }
  },
);

test.each([[844, 390], [1024, 768], [1280, 900]] as const)(
  'Home adds a denser scatter throughout available scenery at %dx%d', (width, height) => {
    const { flies, clip } = getHomeFireflyLayout(width, height, []);
    expect(flies.length).toBeGreaterThanOrEqual(20);
    expect(flies.length).toBeLessThanOrEqual(64);
    expect(Math.max(...flies.map(fly => fly.x)) - Math.min(...flies.map(fly => fly.x)))
      .toBeGreaterThan(clip.width * 0.65);
    expect(Math.max(...flies.map(fly => fly.y)) - Math.min(...flies.map(fly => fly.y)))
      .toBeGreaterThan(height * 0.65);
    expect(flies.some(fly => fly.y < height * 0.25)).toBe(true);
    expect(flies.some(fly => fly.y > height * 0.65)).toBe(true);
  },
);

test('Home lights share varied depth and smooth loops, and remain stable with motion disabled', () => {
  const firstLayout = getHomeFireflyLayout(844, 390, []);
  expect(getHomeFireflyLayout(844, 390, [])).toEqual(firstLayout);
  const far = firstLayout.flies.filter(fly => fly.depth === 'far');
  const near = firstLayout.flies.filter(fly => fly.depth === 'near');
  expect(far.length).toBeGreaterThan(0);
  expect(near.length).toBeGreaterThan(0);
  for (const property of ['radius', 'haloRadius', 'opacity', 'radiusX', 'radiusY'] as const) {
    const farAverage = far.reduce((sum, fly) => sum + fly[property], 0) / far.length;
    const nearAverage = near.reduce((sum, fly) => sum + fly[property], 0) / near.length;
    expect(farAverage).toBeLessThan(nearAverage);
  }
  for (const fly of firstLayout.flies) {
    const start = sampleFirefly(fly, 0, true);
    const end = sampleFirefly(fly, 1, true);
    expect(end.x).toBeCloseTo(start.x, 8);
    expect(end.y).toBeCloseTo(start.y, 8);
    expect(end.opacity).toBeCloseTo(start.opacity, 8);
    const still = sampleFirefly(fly, 0, false);
    expect(still.x).toBe(fly.x);
    expect(still.y).toBe(fly.y);
    expect(still.opacity).toBeGreaterThan(0);
    expect(sampleFirefly(fly, 0.57, false)).toEqual(still);
    expect(sampleFirefly(fly, 1, false)).toEqual(still);
  }
});

test('Home suppresses lights where no scenery remains', () => {
  expect(getHomeFireflyLayout(12, 12, []).flies).toEqual([]);
  expect(getHomeFireflyLayout(844, 390,
    [{ x: 0, y: 0, width: 844, height: 390 }]).flies).toEqual([]);
});

