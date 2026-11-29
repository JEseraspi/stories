import { beforeEach, expect, jest, test } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';
import { StrictMode, type PropsWithChildren } from 'react';
import * as Reanimated from 'react-native-reanimated';

import { useNameArrival } from '@/scenes/useNameArrival';
import { nameSubmissionNod, nameSubmissionStarFrame } from '@/scenes/nameSubmissionMath';
import { useNameSubmission } from '@/scenes/useNameSubmission';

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

async function flushFrames() {
  await act(() => {
    const pending = [...frames.values()];
    frames.clear();
    pending.forEach(callback => callback(0));
  });
}

test('arrival waits for the real layers, plays once and stays settled through reflow and foreground changes', async () => {
  const sequence = jest.spyOn(Reanimated, 'withSequence');
  const timing = jest.spyOn(Reanimated, 'withTiming');
  const { result, rerender } = await renderHook(
    ({ enabled, ready }: { enabled: boolean; ready: boolean }) => useNameArrival(enabled, ready),
    { initialProps: { enabled: true, ready: false } },
  );
  expect(frames.size).toBe(0);
  await rerender({ enabled: true, ready: true });
  await flushFrames();
  expect(sequence).toHaveBeenCalledTimes(1);
  expect(timing).toHaveBeenCalledWith(1, expect.objectContaining({ duration: 1200 }));
  await rerender({ enabled: true, ready: true });
  await rerender({ enabled: false, ready: true });
  expect(result.current.doorOpen.value).toBe(1);
  expect(result.current.greeting.value).toBe(0);
  await rerender({ enabled: true, ready: true });
  await flushFrames();
  expect(sequence).toHaveBeenCalledTimes(1);
  expect(result.current.doorOpen.value).toBe(1);
});

test('reduced motion uses an open door and idle fox without queuing an animation', async () => {
  const sequence = jest.spyOn(Reanimated, 'withSequence');
  const { result } = await renderHook(() => useNameArrival(false, true));
  expect(result.current.doorOpen.value).toBe(1);
  expect(result.current.greeting.value).toBe(0);
  expect(frames.size).toBe(0);
  expect(sequence).not.toHaveBeenCalled();
});

test('unmount and cancellation before the first frame cannot start a stale greeting', async () => {
  const sequence = jest.spyOn(Reanimated, 'withSequence');
  const cancel = jest.spyOn(Reanimated, 'cancelAnimation');
  const { result, unmount } = await renderHook(() => useNameArrival(true, true));
  const { doorOpen, greeting } = result.current;
  expect(frames.size).toBe(1);
  await unmount();
  await flushFrames();
  expect(cancel).toHaveBeenCalledWith(doorOpen);
  expect(cancel).toHaveBeenCalledWith(greeting);
  expect(sequence).not.toHaveBeenCalled();
});

test('StrictMode cancels its abandoned setup without consuming the real arrival', async () => {
  const sequence = jest.spyOn(Reanimated, 'withSequence');
  const wrapper = ({ children }: PropsWithChildren) => <StrictMode>{children}</StrictMode>;
  await renderHook(() => useNameArrival(true, true), { wrapper });
  expect(frames.size).toBe(1);
  await flushFrames();
  expect(sequence).toHaveBeenCalledTimes(1);
});

test('Start feedback is one short occurrence and cannot replay after reflow or foreground changes', async () => {
  const timing = jest.spyOn(Reanimated, 'withTiming');
  const { result, rerender } = await renderHook(
    ({ submitting, enabled }: { submitting: boolean; enabled: boolean }) => useNameSubmission(submitting, enabled),
    { initialProps: { submitting: false, enabled: true } },
  );
  expect(frames.size).toBe(0);
  await rerender({ submitting: true, enabled: true });
  await flushFrames();
  expect(timing).toHaveBeenCalledTimes(1);
  expect(timing).toHaveBeenCalledWith(1, expect.objectContaining({ duration: 600 }));
  await rerender({ submitting: true, enabled: true });
  await rerender({ submitting: true, enabled: false });
  expect(result.current.value).toBe(1);
  await rerender({ submitting: true, enabled: true });
  await flushFrames();
  expect(timing).toHaveBeenCalledTimes(1);
  await rerender({ submitting: false, enabled: true });
  await rerender({ submitting: true, enabled: true });
  await flushFrames();
  expect(timing).toHaveBeenCalledTimes(2);
});

test('a reduced-motion submission is immediately settled and remains consumed when motion returns', async () => {
  const timing = jest.spyOn(Reanimated, 'withTiming');
  const { result, rerender } = await renderHook(
    ({ enabled }: { enabled: boolean }) => useNameSubmission(true, enabled),
    { initialProps: { enabled: false } },
  );
  expect(result.current.value).toBe(1);
  expect(frames.size).toBe(0);
  await rerender({ enabled: true });
  await flushFrames();
  expect(timing).not.toHaveBeenCalled();
});

test('backgrounding or unmount before Start feedback begins cancels its pending frame', async () => {
  const timing = jest.spyOn(Reanimated, 'withTiming');
  const { result, rerender, unmount } = await renderHook(
    ({ enabled }: { enabled: boolean }) => useNameSubmission(true, enabled),
    { initialProps: { enabled: true } },
  );
  expect(frames.size).toBe(1);
  await rerender({ enabled: false });
  await flushFrames();
  expect(result.current.value).toBe(1);
  expect(timing).not.toHaveBeenCalled();
  await unmount();

  const queued = await renderHook(() => useNameSubmission(true, true));
  expect(frames.size).toBe(1);
  await queued.unmount();
  await flushFrames();
  expect(timing).not.toHaveBeenCalled();
});

test('StrictMode leaves one valid Start acknowledgment', async () => {
  const timing = jest.spyOn(Reanimated, 'withTiming');
  const wrapper = ({ children }: PropsWithChildren) => <StrictMode>{children}</StrictMode>;
  await renderHook(() => useNameSubmission(true, true), { wrapper });
  expect(frames.size).toBe(1);
  await flushFrames();
  expect(timing).toHaveBeenCalledTimes(1);
});

test('Start stars travel upward within a small area and end invisible; the fox returns to its stable pose', () => {
  expect(nameSubmissionNod(0)).toBe(0);
  expect(nameSubmissionNod(0.425)).toBeCloseTo(1);
  expect(nameSubmissionNod(1)).toBeCloseTo(0);
  for (const index of [0, 1, 2]) {
    expect(nameSubmissionStarFrame(0, index).opacity).toBe(0);
    expect(nameSubmissionStarFrame(1, index).opacity).toBe(0);
    let previousY = 0;
    for (let step = 0; step <= 100; step++) {
      const progress = step / 100;
      const frame = nameSubmissionStarFrame(progress, index);
      expect(frame.y).toBeLessThanOrEqual(previousY);
      expect(frame.y).toBeGreaterThanOrEqual(-90);
      expect(Math.abs(frame.x)).toBeLessThanOrEqual(73);
      expect(frame.opacity).toBeGreaterThanOrEqual(0);
      expect(frame.opacity).toBeLessThanOrEqual(0.9);
      expect(nameSubmissionNod(progress)).toBeGreaterThanOrEqual(0);
      expect(nameSubmissionNod(progress)).toBeLessThanOrEqual(1);
      previousY = frame.y;
    }
  }
});
