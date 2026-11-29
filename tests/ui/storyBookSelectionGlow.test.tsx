import { expect, jest, test } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import * as Reanimated from 'react-native-reanimated';

import { StoryBookSelectionGlow } from '@/scenes/StoryBookSelectionGlow';
import { buttonLightSeeds } from '@/scenes/buttonGlowMath';
import * as AmbientCycle from '@/scenes/useAmbientCycle';

type AmbientClock = ReturnType<typeof AmbientCycle.useAmbientCycle>;

const hidden = { includeHiddenElements: true };
const props = { storyId: 'bibi-bella', width: 220, height: 310 };
const style = (id: string) => StyleSheet.flatten(screen.getByTestId(id, hidden).props.style);

test('one Play-duration clock drives a decorative ring and ten bounded light motes without moving the book', async () => {
  const cycle = jest.spyOn(AmbientCycle, 'useAmbientCycle');
  const timing = jest.spyOn(Reanimated, 'withTiming');
  await render(<StoryBookSelectionGlow {...props} motionEnabled />);
  expect(cycle).toHaveBeenCalledTimes(1);
  expect(cycle).toHaveBeenCalledWith(true, 4000, 'loop');
  expect(timing).toHaveBeenCalledWith(1, expect.objectContaining({ duration: 4000 }));
  const layer = screen.getByTestId('book-selection-glow-bibi-bella', hidden);
  expect(layer.props.pointerEvents).toBe('none');
  expect(layer.props.accessible).toBe(false);
  expect(layer.props['aria-hidden']).toBe(true);
  expect(layer.props.accessibilityElementsHidden).toBe(true);
  expect(layer.props.importantForAccessibility).toBe('no-hide-descendants');
  expect(layer).toHaveStyle({ position: 'absolute', left: 0, top: 0, width: 220, height: 310 });
  expect(style('book-selection-glow-bibi-bella').transform).toBeUndefined();
  expect(style('book-selection-bloom-bibi-bella').transform).toBeUndefined();
  expect(style('book-selection-bloom-bibi-bella').borderRadius).toBe(9);
  expect(screen.getAllByTestId(/^book-selection-light-bibi-bella-/, hidden)).toHaveLength(buttonLightSeeds.length);
  expect(screen.getAllByTestId(/^book-selection-star-bibi-bella-/, hidden))
    .toHaveLength(buttonLightSeeds.filter(seed => seed.sparkle).length);
  expect(screen.queryAllByRole('button')).toHaveLength(0);
  expect(screen.queryByTestId('mock-skia-canvas', hidden)).toBeNull();
});

test('motion off cancels and resets the live clock, keeps a bright static ring, and unmount cancels a resumed loop', async () => {
  const cycle = jest.spyOn(AmbientCycle, 'useAmbientCycle');
  const cancel = jest.spyOn(Reanimated, 'cancelAnimation');
  const { rerender, unmount } = await render(<StoryBookSelectionGlow {...props} motionEnabled />);
  const running = cycle.mock.results[0]!.value as AmbientClock;
  await rerender(<StoryBookSelectionGlow {...props} motionEnabled={false} />);
  expect(cycle).toHaveBeenLastCalledWith(false, 4000, 'loop');
  expect(cancel).toHaveBeenCalledWith(running);
  const stopped = cycle.mock.results.at(-1)!.value as AmbientClock;
  expect(stopped.value).toBe(0);
  expect(style('book-selection-bloom-bibi-bella').opacity).toBe(1);
  expect(screen.queryAllByTestId(/^book-selection-light-/, hidden)).toHaveLength(0);
  expect(screen.queryAllByTestId(/^book-selection-star-/, hidden)).toHaveLength(0);
  await rerender(<StoryBookSelectionGlow {...props} motionEnabled />);
  const resumed = cycle.mock.results.at(-1)!.value as AmbientClock;
  expect(cycle).toHaveBeenLastCalledWith(true, 4000, 'loop');
  expect(screen.getAllByTestId(/^book-selection-light-/, hidden)).toHaveLength(buttonLightSeeds.length);
  await unmount();
  expect(cancel).toHaveBeenCalledWith(resumed);
});

test.each([
  { width: 0, height: 310 }, { width: -1, height: 310 },
  { width: Number.NaN, height: 310 }, { width: Number.POSITIVE_INFINITY, height: 310 },
  { width: 220, height: 0 }, { width: 220, height: -1 },
  { width: 220, height: Number.NaN }, { width: 220, height: Number.POSITIVE_INFINITY },
])('invalid dimensions do not start a clock or render a glow: %j', async dimensions => {
  const cycle = jest.spyOn(AmbientCycle, 'useAmbientCycle');
  const repeat = jest.spyOn(Reanimated, 'withRepeat');
  await render(<StoryBookSelectionGlow {...props} {...dimensions} motionEnabled />);
  expect(cycle).toHaveBeenLastCalledWith(false, 4000, 'loop');
  expect(repeat).not.toHaveBeenCalled();
  expect(screen.queryByTestId('book-selection-glow-bibi-bella', hidden)).toBeNull();
});
