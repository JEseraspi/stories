import { expect, test } from '@jest/globals';

import { getStoryLibraryFoxGeometry, storyLibraryFoxCycleDuration, storyLibraryFoxFrameAt,
  storyLibraryFoxFrameDurations, storyLibraryFoxSprite } from '@/layout/storyLibraryFoxPresentation';
import { motion } from '@/scenes/motion';

test.each([[170, 240], [86, 120], [194, 210], [260, 240]])(
  'a mirrored %i by %i fox keeps all authored poses and its paw baseline inside the region',
  (width, height) => {
    const fox = getStoryLibraryFoxGeometry(width, height)!;
    const source = storyLibraryFoxSprite;
    const visibleLeft = fox.left + (source.width - source.alphaRight) * fox.scale;
    const visibleRight = fox.left + (source.width - source.alphaLeft) * fox.scale;
    const visibleTop = fox.top + source.alphaTop * fox.scale;
    const paws = fox.top + source.alphaBottom * fox.scale;
    expect(visibleLeft).toBeGreaterThanOrEqual(-0.00001);
    expect(visibleRight).toBeLessThanOrEqual(width + 0.00001);
    expect((visibleLeft + visibleRight) / 2).toBeCloseTo(width / 2);
    expect(visibleTop).toBeGreaterThanOrEqual(-0.00001);
    expect(paws).toBeCloseTo(height - 4);
    expect(paws).toBeCloseTo(fox.groundY);
    expect(fox.width / fox.height).toBeCloseTo(source.width / source.height);
    expect(fox.shadow.cy - fox.shadow.ry).toBeLessThanOrEqual(paws + 1);
    expect(fox.shadow.cy + fox.shadow.ry).toBeLessThanOrEqual(height);
    expect(fox.shadow.cx - fox.shadow.rx).toBeGreaterThanOrEqual(0);
    expect(fox.shadow.cx + fox.shadow.rx).toBeLessThanOrEqual(width);
    expect(fox.shadow.contactCx - fox.shadow.contactRx).toBeGreaterThanOrEqual(0);
    expect(fox.shadow.contactCx + fox.shadow.contactRx).toBeLessThanOrEqual(width);
    expect(fox.shadow.contactCx).toBeLessThan(fox.shadow.cx);
  },
);

test('the canonical error fallback preserves its square aspect and grounded lower paw edge', () => {
  const fox = getStoryLibraryFoxGeometry(200, 180, 'fallback')!;
  expect(fox.width).toBe(fox.height);
  expect(fox.top + 1172 * fox.scale).toBeCloseTo(176);
  expect(fox.top + 59 * fox.scale).toBeGreaterThanOrEqual(-0.00001);
});

test('invalid or undrawably short regions do not create nonfinite geometry', () => {
  for (const invalid of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
    expect(getStoryLibraryFoxGeometry(invalid, 200)).toBeNull();
    expect(getStoryLibraryFoxGeometry(170, invalid)).toBeNull();
  }
  expect(getStoryLibraryFoxGeometry(170, 4)).toBeNull();
});

test('all six authored poses play in order with a short blink and the first movement after 1700 ms', () => {
  expect(storyLibraryFoxFrameDurations.reduce((sum, value) => sum + value, 0)).toBe(storyLibraryFoxCycleDuration);
  expect(storyLibraryFoxCycleDuration).toBe(motion.libraryFoxIdle);
  const sample = (milliseconds: number) => storyLibraryFoxFrameAt(milliseconds / storyLibraryFoxCycleDuration, true);
  expect(sample(0)).toBe(0);
  expect(sample(1699)).toBe(0);
  expect(sample(1700)).toBe(1);
  expect(sample(2349)).toBe(1);
  expect(sample(2350)).toBe(2);
  expect(sample(2999)).toBe(2);
  expect(sample(3000)).toBe(3);
  expect(sample(3139)).toBe(3);
  expect(sample(3140)).toBe(4);
  expect(sample(3790)).toBe(5);
  expect(sample(5199)).toBe(5);
  expect(sample(5200)).toBe(0);
  expect(sample(6900)).toBe(1);
});

test('motion off and invalid clocks retain one open-eyed resting pose', () => {
  for (const phase of [0, 0.5, 1, -1, 10, Number.NaN, Number.POSITIVE_INFINITY]) {
    expect(storyLibraryFoxFrameAt(phase, false)).toBe(0);
  }
  expect(storyLibraryFoxFrameAt(Number.NaN, true)).toBe(0);
  expect(storyLibraryFoxFrameAt(Number.POSITIVE_INFINITY, true)).toBe(0);
});
