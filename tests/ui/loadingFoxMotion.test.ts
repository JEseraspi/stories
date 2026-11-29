import { expect, test } from '@jest/globals';

import { loadingFoxPose } from '@/scenes/loadingFoxMotion';

test('the baby fox keeps running with alternating paws throughout the loop', () => {
  for (const phase of [0.125, 0.25, 0.375, 0.625, 0.75, 0.875]) {
    const pose = loadingFoxPose(phase, true);
    expect(pose.nearFront.upper + 3).toBeCloseTo(-(pose.farFront.upper + 3));
    expect(pose.nearHind.upper - 7).toBeCloseTo(-(pose.farHind.upper - 7));
    expect(pose.nearFront.upper).not.toBe(pose.farFront.upper);
  }
  expect(loadingFoxPose(0.25, true).nearFront.upper).toBeGreaterThan(0);
  expect(loadingFoxPose(0.75, true).nearFront.upper).toBeLessThan(0);
  expect(loadingFoxPose(0, true).nearFront.lower).toBeGreaterThan(loadingFoxPose(0.5, true).nearFront.lower);
});

test('running stays close to the ground without the old high jump or a forward teleport', () => {
  const frames = Array.from({ length: 901 }, (_, index) => loadingFoxPose(index / 900, true));
  expect(Math.min(...frames.map(frame => frame.y))).toBeCloseTo(-4);
  expect(Math.max(...frames.map(frame => frame.y))).toBeCloseTo(0);
  expect(new Set(frames.map(frame => frame.x))).toEqual(new Set([0]));
  expect(frames[0]).toEqual(frames[900]);
  for (let index = 1; index < frames.length; index++) {
    const frame = frames[index]!;
    const previous = frames[index - 1]!;
    for (const key of ['y', 'rotation', 'head', 'tail'] as const) {
      expect(Math.abs(frame[key] - previous[key])).toBeLessThan(1);
    }
    for (const leg of ['nearFront', 'farFront', 'nearHind', 'farHind'] as const) {
      expect(Math.abs(frame[leg].upper - previous[leg].upper)).toBeLessThan(1);
      expect(Math.abs(frame[leg].lower - previous[leg].lower)).toBeLessThan(1);
    }
  }
});

test('articulation is finite and bounded even when a loop samples outside its nominal phase', () => {
  for (let index = -100; index <= 1100; index++) {
    const frame = loadingFoxPose(index / 1000, true);
    expect(frame.y).toBeGreaterThanOrEqual(-4);
    expect(frame.y).toBeLessThanOrEqual(0);
    expect(Math.abs(frame.rotation)).toBeLessThanOrEqual(1.2);
    expect(Math.abs(frame.head)).toBeLessThanOrEqual(1.8);
    expect(Math.abs(frame.tail)).toBeLessThanOrEqual(6);
    expect(frame.shadow).toBeGreaterThanOrEqual(0.9);
    for (const leg of ['nearFront', 'farFront', 'nearHind', 'farHind'] as const) {
      expect(Number.isFinite(frame[leg].upper)).toBe(true);
      expect(Number.isFinite(frame[leg].lower)).toBe(true);
      expect(Math.abs(frame[leg].upper)).toBeLessThan(40);
      expect(Math.abs(frame[leg].lower)).toBeLessThan(55);
    }
  }
});

test('disabled motion always uses the same grounded four-paw pose', () => {
  const standing = loadingFoxPose(0, false);
  for (const phase of [0, 0.1, 0.34, 0.59, 0.84, 1, 123]) {
    expect(loadingFoxPose(phase, false)).toEqual(standing);
  }
  expect(standing).toMatchObject({ x: 0, y: 0, rotation: 0, head: 0, tail: 0, shadow: 1 });
});
