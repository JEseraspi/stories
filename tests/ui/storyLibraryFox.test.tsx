import { beforeEach, expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';

import { StoryLibraryFox } from '@/scenes/StoryLibraryFox';
import { motion } from '@/scenes/motion';
import { useAmbientCycle } from '@/scenes/useAmbientCycle';

jest.mock('@/content/storyMapAssets', () => ({ storyMapFox: 1, storyMapFoxIdleFrames: [10, 11, 12, 13, 14, 15] }));
jest.mock('@/scenes/useAmbientCycle', () => ({ useAmbientCycle: jest.fn() }));

const phase = { value: 0 } as SharedValue<number>;
const bounds = { x: 200, y: 520, width: 170, height: 240 };
const hidden = { includeHiddenElements: true };
const style = (id: string) => StyleSheet.flatten(screen.getByTestId(id, hidden).props.style);
const frame = (index: number) => screen.getByTestId(`story-library-fox-frame-${index}`, hidden);
const visibleFrames = () => Array.from({ length: 6 }, (_, index) => index)
  .filter(index => style(`story-library-fox-frame-${index}`).opacity === 1);
const loadFrames = async () => {
  for (let index = 0; index < 6; index++) await fireEvent(frame(index), 'load');
};

beforeEach(() => {
  phase.value = 0;
  jest.mocked(useAmbientCycle).mockReturnValue(phase);
});

test('the first sprite stays still while loading, then one full-opacity authored frame plays without moving its target or shadow', async () => {
  await render(<StoryLibraryFox bounds={bounds} motionEnabled />);
  expect(screen.getByTestId('story-library-fox-fallback', hidden).props.source).toBe(1);
  expect(useAmbientCycle).toHaveBeenLastCalledWith(false, motion.libraryFoxIdle, 'loop');
  expect(visibleFrames()).toEqual([]);
  await fireEvent(frame(0), 'load');
  expect(screen.queryByTestId('story-library-fox-fallback', hidden)).toBeNull();
  expect(visibleFrames()).toEqual([0]);
  expect(useAmbientCycle).toHaveBeenLastCalledWith(false, motion.libraryFoxIdle, 'loop');
  await loadFrames();
  expect(useAmbientCycle).toHaveBeenLastCalledWith(true, motion.libraryFoxIdle, 'loop');
  const artwork = style('story-library-fox-sprites');
  const shadow = style('story-library-fox-ground-shadow');
  expect(artwork.transform).toEqual([{ scaleX: -1 }]);
  expect(within(screen.getByTestId('story-library-fox', hidden))
    .queryByTestId('story-library-fox-ground-shadow', hidden)).toBeNull();
  for (const [elapsed, expected] of [[1800, 1], [3050, 3], [4000, 5], [5200, 0]]) {
    phase.value = elapsed! / motion.libraryFoxIdle;
    await screen.rerender(<StoryLibraryFox bounds={bounds} motionEnabled />);
    expect(visibleFrames()).toEqual([expected]);
    expect(style('story-library-fox-sprites')).toEqual(artwork);
    expect(style('story-library-fox-ground-shadow')).toEqual(shadow);
    expect(Array.from({ length: 6 }, (_, index) => style(`story-library-fox-frame-${index}`).opacity)
      .every(opacity => opacity === 0 || opacity === 1)).toBe(true);
  }
});

test('motion off immediately opens the eyes and reflow retains decoded frames without restarting loading', async () => {
  await render(<StoryLibraryFox bounds={bounds} motionEnabled />);
  await loadFrames();
  phase.value = 3050 / motion.libraryFoxIdle;
  await screen.rerender(<StoryLibraryFox bounds={bounds} motionEnabled />);
  expect(visibleFrames()).toEqual([3]);
  await screen.rerender(<StoryLibraryFox bounds={bounds} motionEnabled={false} />);
  expect(useAmbientCycle).toHaveBeenLastCalledWith(false, motion.libraryFoxIdle, 'loop');
  expect(visibleFrames()).toEqual([0]);
  await screen.rerender(<StoryLibraryFox bounds={{ ...bounds, width: 260, height: 220 }} motionEnabled={false} />);
  expect(visibleFrames()).toEqual([0]);
  expect(screen.queryByTestId('story-library-fox-fallback', hidden)).toBeNull();
  await screen.rerender(<StoryLibraryFox bounds={bounds} motionEnabled />);
  expect(useAmbientCycle).toHaveBeenLastCalledWith(true, motion.libraryFoxIdle, 'loop');
});

test('a later sprite error stops playback on the healthy first sprite even after late load callbacks', async () => {
  await render(<StoryLibraryFox bounds={bounds} motionEnabled />);
  await loadFrames();
  phase.value = 3050 / motion.libraryFoxIdle;
  await screen.rerender(<StoryLibraryFox bounds={bounds} motionEnabled />);
  expect(visibleFrames()).toEqual([3]);
  await fireEvent(frame(5), 'error');
  expect(visibleFrames()).toEqual([0]);
  expect(screen.queryByTestId('story-library-fox-fallback', hidden)).toBeNull();
  expect(useAmbientCycle).toHaveBeenLastCalledWith(false, motion.libraryFoxIdle, 'loop');
  await fireEvent(frame(5), 'load');
  expect(visibleFrames()).toEqual([0]);
  expect(useAmbientCycle).toHaveBeenLastCalledWith(false, motion.libraryFoxIdle, 'loop');
});

test('a first sprite error preserves the square canonical fallback and never leaves an empty fox', async () => {
  await render(<StoryLibraryFox bounds={bounds} motionEnabled />);
  await fireEvent(frame(0), 'error');
  await loadFrames();
  phase.value = 0.5;
  await screen.rerender(<StoryLibraryFox bounds={bounds} motionEnabled />);
  expect(useAmbientCycle).toHaveBeenLastCalledWith(false, motion.libraryFoxIdle, 'loop');
  expect(visibleFrames()).toEqual([]);
  const fallback = screen.getByTestId('story-library-fox-fallback', hidden);
  expect(fallback.props.source).toBe(1);
  expect(StyleSheet.flatten(fallback.props.style).width).toBe(StyleSheet.flatten(fallback.props.style).height);
  expect(StyleSheet.flatten(fallback.props.style).transform).toEqual([{ scaleX: -1 }]);
});

test('an early later-frame failure leaves canonical visible until the healthy first sprite loads', async () => {
  await render(<StoryLibraryFox bounds={bounds} motionEnabled />);
  await fireEvent(frame(2), 'error');
  expect(screen.getByTestId('story-library-fox-fallback', hidden)).toBeOnTheScreen();
  await fireEvent(frame(0), 'load');
  expect(screen.queryByTestId('story-library-fox-fallback', hidden)).toBeNull();
  expect(visibleFrames()).toEqual([0]);
  expect(useAmbientCycle).toHaveBeenLastCalledWith(false, motion.libraryFoxIdle, 'loop');
});

test('the living fox remains decorative and hidden from assistive navigation', async () => {
  await render(<StoryLibraryFox bounds={bounds} motionEnabled />);
  const layer = screen.getByTestId('story-library-background-fox', hidden);
  expect(layer.props.pointerEvents).toBe('none');
  expect(layer.props.accessible).toBe(false);
  expect(layer.props.accessibilityElementsHidden).toBe(true);
  expect(layer.props.importantForAccessibility).toBe('no-hide-descendants');
  expect(screen.queryAllByRole('button')).toHaveLength(0);
});

test.each([
  { x: 0, y: 0, width: 0, height: 100 },
  { x: Number.NaN, y: 0, width: 170, height: 240 },
  { x: 0, y: Number.POSITIVE_INFINITY, width: 170, height: 240 },
])('an invalid region does not start the sprite clock: %j', async invalidBounds => {
  await render(<StoryLibraryFox bounds={invalidBounds} motionEnabled />);
  expect(screen.queryByTestId('story-library-background-fox', hidden)).toBeNull();
  expect(useAmbientCycle).toHaveBeenLastCalledWith(false, motion.libraryFoxIdle, 'loop');
});
