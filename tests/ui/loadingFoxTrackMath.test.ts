import { expect, test } from '@jest/globals';

import {
  clampLoadingProgress, loadingFoxGrassGrowth, loadingFoxTrackLayout, loadingFoxTrackPose,
} from '@/scenes/loadingFoxTrackMath';

const width = 360;
const runnerSize = loadingFoxTrackLayout(width).runnerSize;

test('the remaining countdown carries a visible right-side fox completely off the left edge', () => {
  expect(loadingFoxTrackPose(0, width, runnerSize, true)).toMatchObject({ x: width - runnerSize, remaining: 100 });
  expect(loadingFoxTrackPose(0.5, width, runnerSize, true).remaining).toBe(50);
  expect(loadingFoxTrackPose(1, width, runnerSize, true)).toMatchObject({ x: -runnerSize, remaining: 0 });
  let previousX = Number.POSITIVE_INFINITY;
  for (let index = 0; index <= 100; index++) {
    const pose = loadingFoxTrackPose(index / 100, width, runnerSize, true);
    expect(pose.x).toBeLessThanOrEqual(previousX);
    previousX = pose.x;
  }
});

test('grass sprouts from right to left and only after the trailing tail passes', () => {
  const positions = [8, 70, 140, 220, 290, 352];
  for (let index = 0; index <= 100; index++) {
    const elapsed = index / 100;
    const tail = loadingFoxTrackPose(elapsed, width, runnerSize, true).tailX;
    const growth = positions.map(position => loadingFoxGrassGrowth(elapsed, position, width, runnerSize, true));
    for (let tuft = 0; tuft < positions.length; tuft++) {
      if (growth[tuft]! > 0) expect(positions[tuft]).toBeGreaterThan(tail);
      if (tuft > 0) expect(growth[tuft]).toBeGreaterThanOrEqual(growth[tuft - 1]!);
    }
  }
});

test('each tuft grows monotonically without overshoot and the whole path is grown at completion', () => {
  for (const position of [8, 70, 140, 220, 290, 352]) {
    let previous = 0;
    expect(loadingFoxGrassGrowth(0, position, width, runnerSize, true)).toBe(0);
    for (let index = 0; index <= 1000; index++) {
      const growth = loadingFoxGrassGrowth(index / 1000, position, width, runnerSize, true);
      expect(growth).toBeGreaterThanOrEqual(previous);
      expect(growth).toBeGreaterThanOrEqual(0);
      expect(growth).toBeLessThanOrEqual(1);
      previous = growth;
    }
    expect(loadingFoxGrassGrowth(1, position, width, runnerSize, true)).toBe(1);
  }
});

test('reduced motion holds a grounded left-side fox and fully grown grass regardless of elapsed time', () => {
  for (const elapsed of [0, 0.2, 0.5, 0.9, 1]) {
    expect(loadingFoxTrackPose(elapsed, width, runnerSize, false).x).toBe(0);
    expect(loadingFoxGrassGrowth(elapsed, 80, width, runnerSize, false)).toBe(1);
  }
});

test('track sizing and externally supplied progress remain bounded', () => {
  expect(loadingFoxTrackLayout(120).runnerSize).toBe(48);
  expect(loadingFoxTrackLayout(0)).toMatchObject({ width: 0, runnerSize: 0 });
  expect(loadingFoxTrackLayout(-20)).toMatchObject({ width: 0, runnerSize: 0 });
  expect(clampLoadingProgress(-2)).toBe(0);
  expect(clampLoadingProgress(2)).toBe(1);
  expect(clampLoadingProgress(Number.NaN)).toBe(0);
  expect(loadingFoxTrackPose(-1, width, runnerSize, true).x).toBe(width - runnerSize);
  expect(loadingFoxTrackPose(2, width, runnerSize, true).x).toBe(-runnerSize);
});
