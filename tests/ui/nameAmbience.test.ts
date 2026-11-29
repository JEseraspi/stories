import { expect, test } from '@jest/globals';

import {
  getNameAmbienceLayout, getNameCloudLayout, nameCloudOffset, nameCloudSky,
  nameFireflyCount, sampleNameFirefly,
} from '@/scenes/nameAmbienceMath';
import type { NameFirefly } from '@/scenes/nameAmbienceMath';
import { getNameBackgroundTransform } from '@/layout/nameComposition';
import type { SceneRect } from '@/layout/homeComposition';

const phoneBrand = { x: 76, y: 14, width: 210, height: 165 };
const phoneScene = {
  sceneryWidth: 362, height: 816,
  protectedAreas: [
    phoneBrand,
    { x: 0, y: 550, width: 362, height: 266 },
    { x: 150, y: 350, width: 100, height: 110 },
  ],
};

const measuredScenes = [
  phoneScene,
  {
    sceneryWidth: 320, height: 568,
    protectedAreas: [
      { x: 60, y: 12, width: 200, height: 132 },
      { x: 0, y: 382, width: 320, height: 186 },
      { x: 142, y: 235, width: 92, height: 90 },
    ],
  },
  {
    sceneryWidth: 696, height: 900,
    protectedAreas: [
      { x: 150, y: 24, width: 360, height: 185 },
      { x: 210, y: 440, width: 150, height: 130 },
      // The native form can be outside the wide layout's scenery column.
      { x: 720, y: 200, width: 500, height: 620 },
    ],
  },
];

function distanceFromRect(x: number, y: number, rect: SceneRect) {
  const dx = x - Math.max(rect.x, Math.min(x, rect.x + rect.width));
  const dy = y - Math.max(rect.y, Math.min(y, rect.y + rect.height));
  return Math.hypot(dx, dy);
}

function flightFrames(fly: NameFirefly) {
  return Array.from({ length: 161 }, (_, step) => sampleNameFirefly(fly, step / 160, true));
}

function travel(fly: NameFirefly) {
  const frames = flightFrames(fly);
  return Math.hypot(
    Math.max(...frames.map(frame => frame.x)) - Math.min(...frames.map(frame => frame.x)),
    Math.max(...frames.map(frame => frame.y)) - Math.min(...frames.map(frame => frame.y)),
  );
}

function average(flies: readonly NameFirefly[], value: (fly: NameFirefly) => number) {
  return flies.reduce((total, fly) => total + value(fly), 0) / flies.length;
}

test.each(measuredScenes)('complete light paths and halos avoid measured scene exclusions in $sceneryWidth×$height', scene => {
  const { clip, flies } = getNameAmbienceLayout(scene);
  expect(clip).toEqual({ x: 0, y: 0, width: scene.sceneryWidth, height: scene.height });
  expect(flies.length).toBeGreaterThan(8);
  expect(flies.length).toBeLessThanOrEqual(nameFireflyCount);
  for (const fly of flies) {
    for (const frame of flightFrames(fly)) {
      expect(frame.x - fly.haloRadius).toBeGreaterThanOrEqual(clip.x - 0.00001);
      expect(frame.x + fly.haloRadius).toBeLessThanOrEqual(clip.x + clip.width + 0.00001);
      expect(frame.y - fly.haloRadius).toBeGreaterThanOrEqual(clip.y - 0.00001);
      expect(frame.y + fly.haloRadius).toBeLessThanOrEqual(clip.y + clip.height + 0.00001);
      for (const area of scene.protectedAreas) {
        expect(distanceFromRect(frame.x, frame.y, area)).toBeGreaterThanOrEqual(fly.haloRadius - 0.00001);
      }
      expect(frame.opacity).toBeGreaterThan(0);
      expect(frame.opacity).toBeLessThanOrEqual(fly.opacity + 0.00001);
      expect(frame.opacity).toBeLessThanOrEqual(1);
    }
  }
});

test('fireflies occupy the upper scenery, brand edges, and valley instead of a fox-height band', () => {
  const { flies } = getNameAmbienceLayout(phoneScene);
  const brand = phoneBrand;
  expect(flies.some(fly => fly.y < 230)).toBe(true);
  expect(flies.some(fly => fly.y > 280 && fly.y < 550)).toBe(true);
  expect(flies.some(fly => fly.y < brand.y + brand.height &&
    (fly.x < brand.x || fly.x > brand.x + brand.width))).toBe(true);
  expect(Math.max(...flies.map(fly => fly.x)) - Math.min(...flies.map(fly => fly.x)))
    .toBeGreaterThan(phoneScene.sceneryWidth * 0.65);
  expect(Math.max(...flies.map(fly => fly.y)) - Math.min(...flies.map(fly => fly.y)))
    .toBeGreaterThan(phoneScene.height * 0.45);
  const occupiedAreas = new Set(flies.map(fly =>
    `${Math.floor(fly.x / (phoneScene.sceneryWidth / 4))}:${Math.floor(fly.y / (phoneScene.height / 5))}`));
  expect(occupiedAreas.size).toBeGreaterThanOrEqual(8);
});

test('the denser scatter adds lights across available scenery without filling protected regions', () => {
  const guarded = getNameAmbienceLayout(phoneScene).flies;
  const open = getNameAmbienceLayout({ sceneryWidth: 390, height: 844 }).flies;
  expect(guarded.length).toBeGreaterThanOrEqual(20);
  expect(open.length).toBeGreaterThanOrEqual(40);
  expect(open.length).toBeLessThanOrEqual(nameFireflyCount);
  expect(guarded.length).toBeLessThan(open.length);
});

test('distant lights are smaller, fainter, and travel less than nearby lights', () => {
  const { flies } = getNameAmbienceLayout(phoneScene);
  const far = flies.filter(fly => fly.depth === 'far');
  const middle = flies.filter(fly => fly.depth === 'middle');
  const near = flies.filter(fly => fly.depth === 'near');
  expect(far.length).toBeGreaterThan(0);
  expect(middle.length).toBeGreaterThan(0);
  expect(near.length).toBeGreaterThan(0);
  for (const property of ['radius', 'haloRadius', 'opacity'] as const) {
    expect(average(far, fly => fly[property])).toBeLessThan(average(middle, fly => fly[property]));
    expect(average(middle, fly => fly[property])).toBeLessThan(average(near, fly => fly[property]));
  }
  expect(average(far, travel)).toBeLessThan(average(near, travel));
});

test('scattered paths are deterministic, varied, and join smoothly at the clock wrap', () => {
  const { flies } = getNameAmbienceLayout(phoneScene);
  expect(getNameAmbienceLayout(phoneScene).flies).toEqual(flies);
  expect(nameFireflyCount).toBeLessThanOrEqual(64);
  const trajectories = new Set<string>();
  for (const fly of flies) {
    const first = sampleNameFirefly(fly, 0, true);
    const last = sampleNameFirefly(fly, 1, true);
    const delta = 0.00001;
    const afterFirst = sampleNameFirefly(fly, delta, true);
    const beforeLast = sampleNameFirefly(fly, 1 - delta, true);
    for (const value of ['x', 'y', 'opacity'] as const) {
      expect(last[value]).toBeCloseTo(first[value], 8);
      const outgoing = (afterFirst[value] - first[value]) / delta;
      const incoming = (last[value] - beforeLast[value]) / delta;
      expect(Math.abs(outgoing - incoming)).toBeLessThan(0.15);
    }
    const frames = flightFrames(fly);
    expect(Math.max(...frames.map(frame => frame.x)) - Math.min(...frames.map(frame => frame.x)))
      .toBeGreaterThan(0.5);
    expect(Math.max(...frames.map(frame => frame.y)) - Math.min(...frames.map(frame => frame.y)))
      .toBeGreaterThan(0.5);
    trajectories.add(frames.filter((_, index) => index % 20 === 0)
      .map(frame => `${(frame.x - fly.x).toFixed(3)},${(frame.y - fly.y).toFixed(3)}`).join(';'));
  }
  expect(trajectories.size).toBe(flies.length);
  expect(new Set(flies.map(fly => fly.direction)).size).toBeGreaterThan(1);
});

test('motion off retains stable lights and clouds regardless of either shared clock', () => {
  const { flies } = getNameAmbienceLayout(phoneScene);
  for (const fly of flies) {
    const frame = sampleNameFirefly(fly, 0, false);
    expect(frame.x).toBe(fly.x);
    expect(frame.y).toBe(fly.y);
    expect(frame.opacity).toBeGreaterThan(0);
    expect(sampleNameFirefly(fly, 0.71, false)).toEqual(frame);
    expect(sampleNameFirefly(fly, 1, false)).toEqual(frame);
  }
  expect(nameCloudOffset(0.4, 0.3, 36, false)).toBe(0);
  expect(nameCloudOffset(0.9, 0, 42, false)).toBe(0);
});

test.each([
  { sceneryWidth: 0, height: 816 },
  { sceneryWidth: 362, height: 0 },
  { sceneryWidth: 12, height: 12 },
  { sceneryWidth: 362, height: 816,
    protectedAreas: [{ x: 0, y: 0, width: 362, height: 816 }] },
])('unavailable scenery suppresses lights without encroaching on exclusions', scene => {
  expect(getNameAmbienceLayout(scene).flies).toEqual([]);
});

test('tiny scenery thins the scatter instead of packing the full particle budget into it', () => {
  const { flies } = getNameAmbienceLayout({ sceneryWidth: 80, height: 72 });
  expect(flies.length).toBeGreaterThan(0);
  expect(flies.length).toBeLessThanOrEqual(2);
});

test('cloud drift is bounded and continuous at its shared loop boundary', () => {
  for (let phase = 0; phase <= 1; phase += 0.01) {
    expect(Math.abs(nameCloudOffset(phase, 0.3, 36, true))).toBeLessThanOrEqual(36);
  }
  expect(nameCloudOffset(0, 0.3, 36, true)).toBeCloseTo(nameCloudOffset(1, 0.3, 36, true));
});

test.each([
  [844, 390], [720, 320], [932, 430],
  [900, 650], [1440, 900],
] as const)('whole cloud canvases stay visible through every drift phase in %ix%i', (width, height) => {
  const plate = getNameBackgroundTransform(width, height);
  const sceneryWidth = width * 0.54;
  const cloud = getNameCloudLayout(sceneryWidth, height, plate);
  expect(cloud).not.toBeNull();
  const sky = nameCloudSky;
  for (let step = 0; step <= 100; step++) {
    const x = cloud!.x + nameCloudOffset(step / 100, 0, cloud!.drift, true);
    expect(x).toBeGreaterThanOrEqual(sky.x);
    expect(x + cloud!.width).toBeLessThanOrEqual(sky.x + sky.width);
    expect(cloud!.y).toBeGreaterThanOrEqual(sky.y);
    expect(cloud!.y + cloud!.height).toBeLessThanOrEqual(sky.y + sky.height);
    expect(plate.x + x * plate.scale).toBeGreaterThanOrEqual(-0.00001);
    expect(plate.x + (x + cloud!.width) * plate.scale).toBeLessThanOrEqual(sceneryWidth + 0.00001);
    expect(plate.y + cloud!.y * plate.scale).toBeGreaterThanOrEqual(-0.00001);
    expect(plate.y + (cloud!.y + cloud!.height) * plate.scale).toBeLessThanOrEqual(height + 0.00001);
  }
});

test('an insufficient visible sky suppresses a cloud rather than cutting its silhouette', () => {
  const plate = getNameBackgroundTransform(844, 390);
  expect(getNameCloudLayout(844, 30, plate)).toBeNull();
  expect(getNameCloudLayout(48, 390, plate)).toBeNull();
});
