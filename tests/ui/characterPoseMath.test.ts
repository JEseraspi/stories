import { expect, test } from '@jest/globals';

import { characterPoseAt, nativeCharacterPoseAt } from '@/scenes/characterPoseMath';
import { loadingFoxBlink } from '@/scenes/LoadingFoxEyes';
import { motion } from '@/scenes/motion';

test('curiosity returns through the same ordered poses with a long resting interval and a seamless loop', () => {
  const phases = [0.5, 0.5 + 1 / 24, 0.5 + 2 / 24, 0.625, 0.5 + 4 / 24, 0.5 + 5 / 24, 0.75];
  const poses = phases.map(phase => {
    const pose = characterPoseAt(phase);
    return pose.from + (pose.to - pose.from) * pose.mix;
  });
  expect(poses).toEqual([0, 1, 2, 3, 2, 1, 0]);
  expect(characterPoseAt(0)).toEqual(characterPoseAt(1));
  expect(characterPoseAt(0.3).resting).toBe(true);
  for (let step = 0; step <= 1000; step++) {
    const pose = characterPoseAt(step / 1000);
    expect(pose.from).toBeGreaterThanOrEqual(0);
    expect(pose.to).toBeLessThanOrEqual(3);
    expect(pose.mix).toBeGreaterThanOrEqual(0);
    expect(pose.mix).toBeLessThanOrEqual(1);
  }
});

test('disabled or invalid clocks always restore the original idle, including during a head tilt', () => {
  for (const phase of [0, 0.55, 0.625, 0.7, 1, Number.NaN, Number.POSITIVE_INFINITY]) {
    expect(characterPoseAt(phase, false)).toEqual({ from: 0, to: 0, mix: 0, resting: true });
  }
  expect(characterPoseAt(Number.NaN).resting).toBe(true);
});

test('native baked frames follow the same forward and return motion with a bounded grid index', () => {
  expect(nativeCharacterPoseAt(0.625)).toBe(12);
  expect(nativeCharacterPoseAt(0.625, false)).toBe(0);
  for (let step = 0; step <= 1000; step++) {
    const index = nativeCharacterPoseAt(step / 1000);
    expect(Number.isInteger(index)).toBe(true);
    expect(index).toBeGreaterThanOrEqual(0);
    expect(index).toBeLessThanOrEqual(12);
  }
});

test('loading fox blinks within short transitions and stays open with motion off', () => {
  expect(loadingFoxBlink(0, true)).toBe(0);
  expect(loadingFoxBlink(820 / motion.foxBlink, true)).toBe(1);
  expect(loadingFoxBlink(960 / motion.foxBlink, true)).toBe(0);
  expect(loadingFoxBlink(1, true)).toBe(0);
  expect(loadingFoxBlink(820 / motion.foxBlink, false)).toBe(0);
});
