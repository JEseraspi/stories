import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import { act, render, renderHook, screen } from '@testing-library/react-native';
import { View } from 'react-native';
import * as Reanimated from 'react-native-reanimated';

import { LoadingProgressBar } from '@/scenes/LoadingProgressBar';
import { useLoadingProgress } from '@/scenes/useLoadingProgress';
import { LoadingCountdown } from '@/ui/loading/LoadingCountdown';
import { LoadingProgress } from '@/ui/loading/LoadingProgress';

jest.mock('@/scenes/LoadingProgressBar', () => ({
  LoadingProgressBar: jest.fn(() => {
    const { View } = require('react-native');
    return <View testID="loading-progress-bar" />;
  }),
}));

// Keep clock identities stable across reflow and motion-preference renders.
jest.mock('react-native-reanimated', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const adapter = jest.requireActual<typeof Reanimated>('react-native-reanimated/mock');
  return {
    ...adapter,
    useSharedValue: (initial: number) => {
      const value = React.useRef<Reanimated.SharedValue<number> | null>(null);
      if (value.current === null) value.current = adapter.useSharedValue(initial);
      return value.current;
    },
  };
});

beforeEach(() => { jest.useFakeTimers(); });
afterEach(() => { jest.useRealTimers(); });

function Progress({ duration, width = 240, motionEnabled = true }: {
  duration?: number; width?: number; motionEnabled?: boolean;
}) {
  const progress = Reanimated.useSharedValue(0);
  return <LoadingProgress progress={progress} width={width} duration={duration} motionEnabled={motionEnabled} />;
}

test('page presentation progress advances monotonically and completes at its exact deadline without visible percentages', async () => {
  await render(<Progress duration={1450} />);
  const value = () => screen.getByRole('progressbar').props.accessibilityValue.now as number;
  expect(screen.getByRole('progressbar', { name: 'Page transition' }))
    .toHaveAccessibilityValue({ min: 0, max: 100, now: 0, text: '0% of page transition' });
  expect(screen.getByRole('progressbar').props).toEqual(expect.objectContaining({
    'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': 0,
    'aria-valuetext': '0% of page transition', 'aria-busy': true,
  }));
  expect(screen.queryByText(/\d+%/)).toBeNull();
  const artworkRenders = jest.mocked(LoadingProgressBar).mock.calls.length;
  const samples = [value()];
  for (let step = 0; step < 18; step++) {
    await act(() => jest.advanceTimersByTime(80));
    samples.push(value());
  }
  expect(samples[1]).toBeGreaterThan(0);
  expect(samples.every((sample, index) => index === 0 || sample >= samples[index - 1]!)).toBe(true);
  expect(value()).toBeLessThan(100);
  await act(() => jest.advanceTimersByTime(9));
  expect(value()).toBeLessThan(100);
  await act(() => jest.advanceTimersByTime(1));
  expect(screen.getByRole('progressbar')).toHaveAccessibilityValue({ now: 100, text: '100% of page transition' });
  expect(screen.getByRole('progressbar')).toHaveProp('accessibilityState', { busy: false });
  expect(screen.getByRole('progressbar').props).toEqual(expect.objectContaining({
    'aria-valuenow': 100, 'aria-valuetext': '100% of page transition', 'aria-busy': false,
  }));
  expect(jest.mocked(LoadingProgressBar)).toHaveBeenCalledTimes(artworkRenders);
  await act(() => jest.advanceTimersByTime(500));
  expect(value()).toBe(100);
});

test('unknown resource loading remains indeterminate and never starts a percentage readout timer', async () => {
  const interval = jest.spyOn(globalThis, 'setInterval');
  await render(<Progress />);
  expect(screen.getAllByRole('progressbar')).toHaveLength(1);
  expect(screen.getByRole('progressbar', { name: 'Getting your story ready' }))
    .toHaveAccessibilityValue({ text: 'Loading' });
  expect(screen.getByRole('progressbar')).toHaveProp('accessibilityState', { busy: true });
  expect(screen.getByRole('progressbar').props.accessibilityValue).toEqual({ text: 'Loading' });
  expect(screen.getByRole('progressbar').props).toEqual(expect.objectContaining({
    'aria-valuetext': 'Loading', 'aria-busy': true,
  }));
  for (const attribute of ['aria-valuemin', 'aria-valuemax', 'aria-valuenow']) {
    expect(screen.getByRole('progressbar').props[attribute]).toBeUndefined();
  }
  expect(interval.mock.calls.some(([, delay]) => delay === 80)).toBe(false);
  await act(() => jest.advanceTimersByTime(10000));
  expect(screen.getByRole('progressbar').props.accessibilityValue).toEqual({ text: 'Loading' });
  expect(screen.getByRole('progressbar').props['aria-valuenow']).toBeUndefined();
});

test('reflow and motion changes preserve the semantic deadline and static motion still finishes progress', async () => {
  const view = await render(<Progress duration={1450} />);
  await act(() => jest.advanceTimersByTime(720));
  const elapsed = screen.getByRole('progressbar').props.accessibilityValue.now as number;
  expect(elapsed).toBeGreaterThan(0);
  expect(elapsed).toBeLessThan(100);
  await view.rerender(<Progress duration={1450} width={480} motionEnabled={false} />);
  expect(screen.getByRole('progressbar')).toHaveAccessibilityValue({ now: elapsed });
  expect(screen.getByRole('progressbar')).toHaveStyle({ width: 480 });
  expect(jest.mocked(LoadingProgressBar).mock.calls.at(-1)?.[0]).toEqual(expect.objectContaining({
    width: 480, motionEnabled: false,
  }));
  await act(() => jest.advanceTimersByTime(729));
  expect(screen.getByRole('progressbar').props.accessibilityValue.now).toBeLessThan(100);
  await act(() => jest.advanceTimersByTime(1));
  expect(screen.getByRole('progressbar')).toHaveAccessibilityValue({ now: 100 });
});

test('unmount cancels the isolated semantic progress interval and exact completion timeout', async () => {
  const interval = jest.spyOn(globalThis, 'setInterval');
  const timeout = jest.spyOn(globalThis, 'setTimeout');
  const clearInterval = jest.spyOn(globalThis, 'clearInterval');
  const clearTimeout = jest.spyOn(globalThis, 'clearTimeout');
  const view = await render(<Progress duration={1450} />);
  const intervalIndex = interval.mock.calls.findIndex(([, delay]) => delay === 80);
  const timeoutIndex = timeout.mock.calls.findIndex(([, delay]) => delay === 1450);
  expect(intervalIndex).toBeGreaterThanOrEqual(0);
  expect(timeoutIndex).toBeGreaterThanOrEqual(0);
  const intervalHandle = interval.mock.results[intervalIndex]?.value as ReturnType<typeof setInterval>;
  const timeoutHandle = timeout.mock.results[timeoutIndex]?.value as ReturnType<typeof setTimeout>;
  await act(() => jest.advanceTimersByTime(320));
  await view.unmount();
  expect(clearInterval).toHaveBeenCalledWith(intervalHandle);
  expect(clearTimeout).toHaveBeenCalledWith(timeoutHandle);
  await act(() => jest.advanceTimersByTime(10000));
  expect(screen.queryByRole('progressbar')).toBeNull();
});

test('switching to indeterminate loading cancels the old page presentation readout', async () => {
  const view = await render(<Progress duration={1450} />);
  await act(() => jest.advanceTimersByTime(720));
  await view.rerender(<Progress />);
  await act(() => jest.advanceTimersByTime(1450));
  expect(screen.getByRole('progressbar', { name: 'Getting your story ready' }).props.accessibilityValue)
    .toEqual({ text: 'Loading' });
});

test('a changed presentation duration starts a fresh semantic deadline and cancels its predecessor', async () => {
  const view = await render(<Progress duration={1450} />);
  await act(() => jest.advanceTimersByTime(720));
  expect(screen.getByRole('progressbar').props.accessibilityValue.now).toBeGreaterThan(0);
  await view.rerender(<Progress duration={1600} />);
  expect(screen.getByRole('progressbar')).toHaveAccessibilityValue({ now: 0 });
  await act(() => jest.advanceTimersByTime(730));
  const elapsed = screen.getByRole('progressbar').props.accessibilityValue.now as number;
  expect(elapsed).toBeGreaterThan(0);
  expect(elapsed).toBeLessThan(100);
  await act(() => jest.advanceTimersByTime(869));
  expect(screen.getByRole('progressbar').props.accessibilityValue.now).toBeLessThan(100);
  await act(() => jest.advanceTimersByTime(1));
  expect(screen.getByRole('progressbar')).toHaveAccessibilityValue({ now: 100 });
});

test('the native countdown descends monotonically from 100 and reaches zero at the exact deadline', async () => {
  await render(<LoadingCountdown duration={1450} />);
  const value = () => screen.getByRole('progressbar').props.accessibilityValue.now as number;
  expect(value()).toBe(100);
  expect(screen.getByRole('progressbar')).toHaveTextContent('100%');
  const samples = [value()];
  for (let step = 0; step < 18; step++) {
    await act(() => jest.advanceTimersByTime(80));
    samples.push(value());
  }
  expect(samples[1]).toBeLessThan(100);
  expect(samples.every((sample, index) => index === 0 || sample <= samples[index - 1]!)).toBe(true);
  expect(value()).toBeGreaterThan(0);
  await act(() => jest.advanceTimersByTime(9));
  expect(value()).toBeGreaterThan(0);
  await act(() => jest.advanceTimersByTime(1));
  expect(value()).toBe(0);
  expect(screen.getByRole('progressbar')).toHaveTextContent('0%');
  expect(screen.getByRole('progressbar')).toHaveAccessibilityValue({ text: '0% remaining' });
  await act(() => jest.advanceTimersByTime(500));
  expect(value()).toBe(0);
});

test('reflow and a font-mode update retain the elapsed deadline and readable native text', async () => {
  const view = await render(<View style={{ width: 240 }}><LoadingCountdown duration={1450} /></View>);
  await act(() => jest.advanceTimersByTime(720));
  const remaining = screen.getByRole('progressbar').props.accessibilityValue.now as number;
  expect(remaining).toBeGreaterThan(0);
  expect(remaining).toBeLessThan(100);
  await view.rerender(<View style={{ width: 480 }}><LoadingCountdown duration={1450} systemText /></View>);
  expect(screen.getByRole('progressbar')).toHaveAccessibilityValue({ now: remaining });
  expect(screen.getByText(`${remaining}%`)).not.toHaveStyle({ fontFamily: 'Fraunces-SemiBold' });
  await act(() => jest.advanceTimersByTime(730));
  expect(screen.getByRole('progressbar')).toHaveAccessibilityValue({ now: 0 });
});

test('unmount releases countdown timers instead of retaining updates after the screen leaves', async () => {
  const interval = jest.spyOn(globalThis, 'setInterval');
  const timeout = jest.spyOn(globalThis, 'setTimeout');
  const clearInterval = jest.spyOn(globalThis, 'clearInterval');
  const clearTimeout = jest.spyOn(globalThis, 'clearTimeout');
  const view = await render(<LoadingCountdown duration={1450} />);
  const intervalIndex = interval.mock.calls.findIndex(([, delay]) => delay === 80);
  const timeoutIndex = timeout.mock.calls.findIndex(([, delay]) => delay === 1450);
  expect(intervalIndex).toBeGreaterThanOrEqual(0);
  expect(timeoutIndex).toBeGreaterThanOrEqual(0);
  const intervalHandle = interval.mock.results[intervalIndex]?.value as ReturnType<typeof setInterval>;
  const timeoutHandle = timeout.mock.results[timeoutIndex]?.value as ReturnType<typeof setTimeout>;
  await act(() => jest.advanceTimersByTime(320));
  await view.unmount();
  expect(clearInterval).toHaveBeenCalledWith(intervalHandle);
  expect(clearTimeout).toHaveBeenCalledWith(timeoutHandle);
  await act(() => jest.advanceTimersByTime(10000));
  expect(screen.queryByRole('progressbar')).toBeNull();
});

test('bounded progress replaces the ambient loop and disabling motion cancels its clock', async () => {
  const repeat = jest.spyOn(Reanimated, 'withRepeat');
  const cancel = jest.spyOn(Reanimated, 'cancelAnimation');
  const timing = jest.spyOn(Reanimated, 'withTiming');
  const { result, rerender, unmount } = await renderHook(
    ({ motion, duration }: { motion: boolean; duration: number | undefined }) => useLoadingProgress(motion, duration),
    { initialProps: { motion: true, duration: undefined as number | undefined } },
  );
  const looping = result.current;
  expect(repeat).toHaveBeenCalled();
  repeat.mockClear();
  cancel.mockClear();
  await rerender({ motion: true, duration: 1450 });
  const bounded = result.current;
  expect(bounded).not.toBe(looping);
  expect(repeat).not.toHaveBeenCalled();
  expect(cancel).toHaveBeenCalledWith(looping);
  timing.mockClear();
  cancel.mockClear();
  await rerender({ motion: false, duration: 1450 });
  expect(result.current).toBe(bounded);
  expect(bounded.value).toBe(1);
  expect(timing).not.toHaveBeenCalled();
  expect(repeat).not.toHaveBeenCalled();
  expect(cancel).toHaveBeenCalledWith(bounded);
  cancel.mockClear();
  await unmount();
  expect(cancel).toHaveBeenCalledWith(bounded);
});
