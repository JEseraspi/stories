import { beforeEach, expect, jest, test } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';
import { StrictMode, type PropsWithChildren } from 'react';
import * as Reanimated from 'react-native-reanimated';

import { blinkOpacity, lanternGlowOpacity, periodicOffset } from '@/scenes/homeMotionMath';
import { useAmbientCycle } from '@/scenes/useAmbientCycle';
import { useHomeGreeting } from '@/scenes/useHomeGreeting';

test('blinks stay open for most of the cycle and return to open without a loop seam', () => {
  const values = Array.from({ length: 1001 }, (_, i) => blinkOpacity(i / 1000));
  expect(values.every(value => value >= 0 && value <= 1)).toBe(true);
  expect(values.filter(value => value > 0).length).toBeLessThan(40);
  expect(blinkOpacity(0)).toBe(0);
  expect(blinkOpacity(0.98)).toBe(1);
  expect(blinkOpacity(1)).toBe(0);
});

test('scenery offsets join at the loop boundary and remain bounded', () => {
  for (const offset of [0, 0.25, 0.55, 0.8]) {
    expect(periodicOffset(0, offset)).toBeCloseTo(periodicOffset(1, offset));
    for (let i = 0; i <= 100; i++) expect(Math.abs(periodicOffset(i / 100, offset))).toBeLessThanOrEqual(1);
  }
});

test('background lanterns brighten smoothly, stay bounded, stagger, and join across the loop seam', () => {
  for (const offset of [0, 0.173, 0.346, 0.519]) {
    const values = Array.from({ length: 1001 }, (_, i) => lanternGlowOpacity(i / 1000, offset, true));
    expect(Math.min(...values)).toBeGreaterThanOrEqual(0.08);
    expect(Math.max(...values)).toBeLessThanOrEqual(1);
    expect(Math.max(...values) - Math.min(...values)).toBeGreaterThan(0.9);
    expect(values[0]).toBeCloseTo(values[1000]!);
    for (let i = 1; i < values.length; i++) {
      expect(Math.abs(values[i]! - values[i - 1]!)).toBeLessThan(0.01);
    }
  }
  expect(lanternGlowOpacity(0, 0, true)).not.toBeCloseTo(lanternGlowOpacity(0, 0.173, true));
});

test('disabled lantern glow stays steady regardless of clock or stagger phase', () => {
  for (const offset of [0, 0.173, 0.519]) {
    for (const phase of [0, 0.25, 0.5, 0.75, 1]) {
      expect(lanternGlowOpacity(phase, offset, false)).toBe(0.22);
    }
  }
});

test('disabling motion cancels the active loop, resets its pose, and unmount cancels a resumed loop', async () => {
  const cancel = jest.spyOn(Reanimated, 'cancelAnimation');
  const { result, rerender, unmount } = await renderHook(
    ({ enabled }: { enabled: boolean }) => useAmbientCycle(enabled, 8000, 'loop'),
    { initialProps: { enabled: true } },
  );
  const running = result.current;
  await rerender({ enabled: false });
  expect(cancel).toHaveBeenCalledWith(running);
  expect(result.current.value).toBe(0);
  await rerender({ enabled: true });
  const resumed = result.current;
  await unmount();
  expect(cancel).toHaveBeenCalledWith(resumed);
});

const frames = new Map<number, FrameRequestCallback>();
let nextFrame = 0;
beforeEach(() => {
  frames.clear();
  jest.spyOn(globalThis, 'requestAnimationFrame').mockImplementation(callback => {
    const id = ++nextFrame;
    frames.set(id, callback);
    return id;
  });
  jest.spyOn(globalThis, 'cancelAnimationFrame').mockImplementation(id => {
    if (typeof id === 'number') frames.delete(id);
  });
});

async function flushStartFrames() {
  await act(() => {
    const pending = [...frames.values()];
    frames.clear();
    pending.forEach(callback => callback(0));
  });
}

test('greeting waits for its assets, plays once, and does not replay on visibility or layout rerenders', async () => {
  const sequence = jest.spyOn(Reanimated, 'withSequence');
  const { rerender } = await renderHook(
    ({ enabled, ready }: { enabled: boolean; ready: boolean }) => useHomeGreeting(enabled, ready),
    { initialProps: { enabled: true, ready: false } },
  );
  expect(frames.size).toBe(0);
  await rerender({ enabled: true, ready: true });
  await flushStartFrames();
  expect(sequence).toHaveBeenCalledTimes(1);
  await rerender({ enabled: false, ready: true });
  await rerender({ enabled: true, ready: true });
  await flushStartFrames();
  expect(sequence).toHaveBeenCalledTimes(1);
});

test('unmount cancels a queued greeting before it can start', async () => {
  const sequence = jest.spyOn(Reanimated, 'withSequence');
  const { unmount } = await renderHook(() => useHomeGreeting(true, true));
  expect(frames.size).toBe(1);
  await unmount();
  await flushStartFrames();
  expect(sequence).not.toHaveBeenCalled();
});

test('StrictMode leaves one valid greeting rather than consuming the cancelled setup', async () => {
  const sequence = jest.spyOn(Reanimated, 'withSequence');
  const wrapper = ({ children }: PropsWithChildren) => <StrictMode>{children}</StrictMode>;
  await renderHook(() => useHomeGreeting(true, true), { wrapper });
  expect(frames.size).toBe(1);
  await flushStartFrames();
  expect(sequence).toHaveBeenCalledTimes(1);
});
