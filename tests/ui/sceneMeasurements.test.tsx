import { beforeEach, expect, jest, test } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';
import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';

import { useSceneMeasurements } from '@/layout/useSceneMeasurements';

type MeasurementRequest = {
  relativeTo: unknown;
  succeed: (x: number, y: number, width: number, height: number) => void;
  fail: (() => void) | undefined;
};
type NativeView = ComponentRef<typeof View>;

function nativeTarget() {
  const requests: MeasurementRequest[] = [];
  const measureLayout = jest.fn((relativeTo: unknown, succeed: MeasurementRequest['succeed'], fail?: () => void) => {
    requests.push({ relativeTo, succeed, fail });
  });
  const ref: RefObject<NativeView | null> = { current: { measureLayout } as unknown as NativeView };
  return { ref, requests, measureLayout };
}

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

async function flushFrame() {
  await act(() => {
    const pending = [...frames.values()];
    frames.clear();
    pending.forEach(callback => callback(0));
  });
}

async function settleLayout() {
  await flushFrame();
  await flushFrame();
}

test('scene guards wait for settled layout and every target, preserving target order and canvas inset', async () => {
  const parent = nativeTarget();
  const brand = nativeTarget();
  const actions = nativeTarget();
  const targets = [brand.ref, actions.ref];
  const { result } = await renderHook(() => useSceneMeasurements(parent.ref, targets, 'compact', 2));
  expect(result.current).toBeNull();
  await flushFrame();
  expect(brand.measureLayout).not.toHaveBeenCalled();
  await flushFrame();
  expect(brand.requests[0]?.relativeTo).toBe(parent.ref.current);
  expect(actions.requests[0]?.relativeTo).toBe(parent.ref.current);

  await act(() => actions.requests[0]?.succeed(30, 405, 340, 232));
  expect(result.current).toBeNull();
  await act(() => brand.requests[0]?.succeed(61, 107, 280, 160));
  expect(result.current).toEqual([
    { x: 59, y: 105, width: 280, height: 160 },
    { x: 28, y: 403, width: 340, height: 232 },
  ]);
});

test('a position-only reflow remeasures unchanged-size views and protects the scene until fresh coordinates arrive', async () => {
  const parent = nativeTarget();
  const target = nativeTarget();
  const targets = [target.ref];
  const { result, rerender } = await renderHook(
    ({ revision }: { revision: string }) => useSceneMeasurements(parent.ref, targets, revision),
    { initialProps: { revision: 'compact' } },
  );
  await settleLayout();
  await act(() => target.requests[0]?.succeed(22, 64, 346, 720));
  expect(result.current).toEqual([{ x: 22, y: 64, width: 346, height: 720 }]);

  await rerender({ revision: 'wide' });
  expect(result.current).toBeNull();
  await settleLayout();
  expect(target.measureLayout).toHaveBeenCalledTimes(2);
  await act(() => target.requests[1]?.succeed(560, 110, 346, 720));
  expect(result.current).toEqual([{ x: 560, y: 110, width: 346, height: 720 }]);
});

test('callbacks from an earlier responsive layout cannot restore stale protections', async () => {
  const parent = nativeTarget();
  const target = nativeTarget();
  const targets = [target.ref];
  const { result, rerender } = await renderHook(
    ({ revision }: { revision: string }) => useSceneMeasurements(parent.ref, targets, revision),
    { initialProps: { revision: 'compact' } },
  );
  await settleLayout();
  const oldRequest = target.requests[0];
  await rerender({ revision: 'wide' });
  await act(() => oldRequest?.succeed(22, 64, 346, 720));
  expect(result.current).toBeNull();
  await settleLayout();
  await act(() => target.requests[1]?.succeed(560, 110, 442, 600));
  expect(result.current).toEqual([{ x: 560, y: 110, width: 442, height: 600 }]);
  await act(() => oldRequest?.succeed(22, 64, 346, 720));
  expect(result.current).toEqual([{ x: 560, y: 110, width: 442, height: 600 }]);
});

test('unmount cancels a pending settling frame and safely ignores an outstanding native callback', async () => {
  const parent = nativeTarget();
  const target = nativeTarget();
  const targets = [target.ref];
  const pendingFrame = await renderHook(() => useSceneMeasurements(parent.ref, targets, 'pending'));
  await flushFrame();
  expect(frames.size).toBe(1);
  await pendingFrame.unmount();
  expect(frames.size).toBe(0);
  await settleLayout();
  expect(target.measureLayout).not.toHaveBeenCalled();

  const pendingNative = await renderHook(() => useSceneMeasurements(parent.ref, targets, 'measuring'));
  await settleLayout();
  const request = target.requests[0];
  await pendingNative.unmount();
  await act(() => request?.succeed(22, 64, 346, 720));
  expect(pendingNative.result.current).toBeNull();
  expect(frames.size).toBe(0);
});

test('an unmeasurable target keeps scenery protected until a later revision measures every target', async () => {
  const parent = nativeTarget();
  const brand = nativeTarget();
  const actions = nativeTarget();
  const targets = [brand.ref, actions.ref];
  const { result, rerender } = await renderHook(
    ({ revision }: { revision: string }) => useSceneMeasurements(parent.ref, targets, revision),
    { initialProps: { revision: 'initial' } },
  );
  await settleLayout();
  await act(() => {
    brand.requests[0]?.succeed(61, 107, 280, 160);
    actions.requests[0]?.fail?.();
  });
  expect(result.current).toBeNull();
  await rerender({ revision: 'measurable' });
  await settleLayout();
  await act(() => {
    brand.requests[1]?.succeed(61, 107, 280, 160);
    actions.requests[1]?.succeed(30, 405, 340, 232);
  });
  expect(result.current).toHaveLength(2);
});
