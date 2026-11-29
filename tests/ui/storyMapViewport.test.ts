import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';
import type { ComponentRef } from 'react';
import type { LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

import { getStoryMapViewportAnchor, getStoryMapViewportOffset } from '@/layout/storyMapViewport';
import type { MapPressable } from '@/ui/story-map/MapPressable';
import { useStoryMapViewport } from '@/ui/story-map/useStoryMapViewport';

const entries = Array.from({ length: 24 }, (_, index) => ({ storyId: `story-${index}` }));

test('horizontal resize preserves the same visible book and proportional position', () => {
  const anchor = getStoryMapViewportAnchor({ entries,
    rects: new Map([['story-3', { x: 1300, width: 400 }], ['story-4', { x: 1750, width: 400 }]]),
    scrollX: 1400, width: 844, selectedId: null });
  expect(anchor).toEqual({ storyId: 'story-3', offsetRatio: 0.25 });
  expect(getStoryMapViewportOffset(anchor!, { x: 500, width: 200 }, 18, 390)).toBe(550);
});

test('a visible selected preview remains the anchor when neighboring books share the viewport', () => {
  const rects = new Map([['story-3', { x: 600, width: 240 }], ['story-4', { x: 880, width: 240 }],
    ['story-8', { x: 2000, width: 240 }]]);
  const viewport = { entries, rects, scrollX: 600, width: 844 };
  expect(getStoryMapViewportAnchor({ ...viewport, selectedId: 'story-4' })?.storyId).toBe('story-4');
  expect(getStoryMapViewportAnchor({ ...viewport, selectedId: 'story-8' })?.storyId).toBe('story-3');
});

test('a selected later book is brought into a smaller viewport rather than lost to the old leading gap', () => {
  const anchor = getStoryMapViewportAnchor({ entries,
    rects: new Map([['story-0', { x: 18, width: 240 }], ['story-3', { x: 822, width: 240 }]]),
    scrollX: 0, width: 1366, selectedId: 'story-3' });
  expect(anchor?.storyId).toBe('story-3');
  const offset = getStoryMapViewportOffset(anchor!, { x: 618, width: 168 }, 18, 390)!;
  expect(offset).toBe(414);
  expect(618 + 168).toBeLessThanOrEqual(offset + 390 - 18);
});

test('starting at the first book stays at the beginning; ordinary leading spacing is retained', () => {
  const viewport = { entries, rects: new Map([['story-3', { x: 800, width: 400 }]]), width: 390, selectedId: null };
  expect(getStoryMapViewportAnchor({ ...viewport, scrollX: 0 })).toBeNull();
  const anchor = getStoryMapViewportAnchor({ ...viewport, scrollX: 700 });
  expect(anchor).toEqual({ storyId: 'story-3', offsetRatio: -0.25 });
  expect(getStoryMapViewportOffset(anchor!, { x: 500, width: 200 }, 18, 390)).toBe(450);
});

test('invalid measurements cannot create a restoration offset', () => {
  expect(getStoryMapViewportAnchor({ entries, rects: new Map([
    ['story-0', { x: Number.NaN, width: 100 }], ['story-1', { x: 300, width: 0 }],
  ]), scrollX: 200, width: 390, selectedId: null })).toBeNull();
  expect(getStoryMapViewportOffset({ storyId: 'story-0', offsetRatio: 0.5 }, { x: 300, width: 0 }, 18)).toBeNull();
});

type Measurement = { relativeTo: unknown; succeed: (x: number, y: number, width: number, height: number) => void };
function nativeTarget() {
  const measurements: Measurement[] = [];
  return { measurements,
    target: { measureLayout: (relativeTo: unknown, succeed: Measurement['succeed']) => measurements.push({ relativeTo, succeed }) } as unknown as ComponentRef<typeof MapPressable>,
  };
}
const frames = new Map<number, FrameRequestCallback>();
let nextFrame = 0;
beforeEach(() => {
  frames.clear();
  jest.spyOn(globalThis, 'requestAnimationFrame').mockImplementation(callback => {
    const id = ++nextFrame; frames.set(id, callback); return id;
  });
  jest.spyOn(globalThis, 'cancelAnimationFrame').mockImplementation(id => {
    if (typeof id === 'number') frames.delete(id);
  });
});
afterEach(() => { jest.useRealTimers(); });
async function settleLayout() {
  for (let frame = 0; frame < 2; frame++) await act(() => {
    const pending = [...frames.values()]; frames.clear(); pending.forEach(callback => callback(0));
  });
}
function scroll(x: number, viewportWidth = 390, contentWidth = 5000) {
  return { nativeEvent: { contentOffset: { x, y: 0 }, contentSize: { width: contentWidth, height: 360 },
    layoutMeasurement: { width: viewportWidth, height: 360 } } } as NativeSyntheticEvent<NativeScrollEvent>;
}
function layout(width: number) {
  return { nativeEvent: { layout: { x: 0, y: 0, width, height: 360 } } } as LayoutChangeEvent;
}
function mockList(result: { current: ReturnType<typeof useStoryMapViewport> }) {
  const innerView = {};
  const scrollToOffset = jest.fn(); const scrollToIndex = jest.fn();
  result.current.listRef.current = { getNativeScrollRef: () => ({ getInnerViewRef: () => innerView }),
    scrollToOffset, scrollToIndex } as unknown as NonNullable<typeof result.current.listRef.current>;
  return { innerView, scrollToOffset, scrollToIndex };
}
const defaults = { entries, revision: 'phone', width: 390, itemWidth: 220, padding: 18, gap: 20, selectedId: null };

test('native x measurements restore a scrolled book and reject measurements from an older revision', async () => {
  const book = nativeTarget();
  const hook = await renderHook(({ revision, width, itemWidth }: { revision: string; width: number; itemWidth: number }) =>
    useStoryMapViewport({ ...defaults, revision, width, itemWidth }),
  { initialProps: { revision: 'phone', width: 390, itemWidth: 220 } });
  const list = mockList(hook.result);
  await act(() => hook.result.current.registerTarget('story-3', book.target)); await settleLayout();
  expect(book.measurements[0]?.relativeTo).toBe(list.innerView);
  await act(() => book.measurements[0]?.succeed(1300, 0, 400, 300));
  await act(() => hook.result.current.onScroll(scroll(1400)));
  await act(() => hook.result.current.onContentSizeChange()); await settleLayout();
  const stale = book.measurements.at(-1)!;
  await hook.rerender({ revision: 'desktop', width: 1366, itemWidth: 280 });
  await act(() => stale.succeed(9999, 0, 400, 300));
  expect(list.scrollToOffset).not.toHaveBeenCalled();
  await settleLayout();
  await act(() => book.measurements.at(-1)?.succeed(500, 0, 200, 300));
  expect(list.scrollToOffset).toHaveBeenLastCalledWith({ offset: 550, animated: false });
  await act(() => stale.succeed(9999, 0, 400, 300));
  expect(list.scrollToOffset).toHaveBeenCalledTimes(1);
});

test('settling cell positions correct restoration until quiet, then ordinary scrolling is free', async () => {
  jest.useFakeTimers({ doNotFake: ['requestAnimationFrame', 'cancelAnimationFrame'] });
  const book = nativeTarget();
  const hook = await renderHook(({ revision }: { revision: string }) => useStoryMapViewport({ ...defaults, revision }),
    { initialProps: { revision: 'phone' } });
  const list = mockList(hook.result);
  await act(() => hook.result.current.registerTarget('story-3', book.target)); await settleLayout();
  await act(() => { book.measurements.at(-1)?.succeed(1300, 0, 400, 300); hook.result.current.onScroll(scroll(1400)); });
  await hook.rerender({ revision: 'resized' }); await settleLayout();
  await act(() => book.measurements.at(-1)?.succeed(500, 0, 200, 300));
  expect(list.scrollToOffset).toHaveBeenLastCalledWith({ offset: 550, animated: false });
  await act(() => jest.advanceTimersByTime(150));
  await act(() => hook.result.current.onContentSizeChange()); await settleLayout();
  await act(() => book.measurements.at(-1)?.succeed(700, 0, 200, 300));
  expect(list.scrollToOffset).toHaveBeenLastCalledWith({ offset: 750, animated: false });
  await act(() => jest.advanceTimersByTime(250));
  await act(() => { hook.result.current.onScroll(scroll(900)); hook.result.current.onContentSizeChange(); });
  await settleLayout();
  await act(() => book.measurements.at(-1)?.succeed(1100, 0, 200, 300));
  expect(list.scrollToOffset).toHaveBeenCalledTimes(2);
});

test('an unmounted book is restored by its catalog index without section or decorative-slot arithmetic', async () => {
  const book = nativeTarget();
  const hook = await renderHook(({ revision }: { revision: string }) => useStoryMapViewport({ ...defaults, revision }),
    { initialProps: { revision: 'phone' } });
  const list = mockList(hook.result);
  await act(() => hook.result.current.registerTarget('story-17', book.target)); await settleLayout();
  await act(() => { book.measurements.at(-1)?.succeed(3700, 0, 200, 300); hook.result.current.onScroll(scroll(3750)); });
  await act(() => hook.result.current.registerTarget('story-17', null));
  await hook.rerender({ revision: 'resized' }); await settleLayout();
  expect(list.scrollToIndex).toHaveBeenLastCalledWith({ index: 17, viewOffset: 18, animated: false });
  await act(() => hook.result.current.onScrollToIndexFailed({ index: 17, highestMeasuredFrameIndex: 1, averageItemLength: 220 }));
  expect(list.scrollToOffset).toHaveBeenLastCalledWith({ offset: 3740, animated: false });
  const remounted = nativeTarget();
  await act(() => hook.result.current.registerTarget('story-17', remounted.target)); await settleLayout();
  await act(() => remounted.measurements.at(-1)?.succeed(4000, 0, 200, 300));
  expect(list.scrollToOffset).toHaveBeenLastCalledWith({ offset: 4050, animated: false });
});

test('a drag cancels a pending resize and unmount rejects outstanding native measurements', async () => {
  const book = nativeTarget();
  const hook = await renderHook(({ revision }: { revision: string }) => useStoryMapViewport({ ...defaults, revision }),
    { initialProps: { revision: 'phone' } });
  const list = mockList(hook.result);
  await act(() => hook.result.current.registerTarget('story-3', book.target)); await settleLayout();
  await act(() => { book.measurements.at(-1)?.succeed(1300, 0, 400, 300); hook.result.current.onScroll(scroll(1400)); });
  await hook.rerender({ revision: 'resized' }); await settleLayout();
  await act(() => hook.result.current.onScrollBeginDrag());
  await act(() => book.measurements.at(-1)?.succeed(500, 0, 200, 300));
  expect(list.scrollToOffset).not.toHaveBeenCalled();
  await act(() => hook.result.current.onContentSizeChange()); await settleLayout();
  const stale = book.measurements.at(-1)!;
  await hook.unmount();
  expect(frames.size).toBe(0);
  await act(() => stale.succeed(1000, 0, 200, 300));
  expect(list.scrollToOffset).not.toHaveBeenCalled();
});

test('the beginning stays at offset zero after rotation', async () => {
  const hook = await renderHook(({ revision }: { revision: string }) => useStoryMapViewport({ ...defaults, revision }),
    { initialProps: { revision: 'phone' } });
  const list = mockList(hook.result);
  await hook.rerender({ revision: 'resized' }); await settleLayout();
  expect(list.scrollToOffset).toHaveBeenCalledWith({ offset: 0, animated: false });
});

test('a preview selected at the start of a wide shelf stays reachable after shrinking to a phone', async () => {
  const selected = nativeTarget();
  const hook = await renderHook(({ width, itemWidth }: { width: number; itemWidth: number }) =>
    useStoryMapViewport({ ...defaults, width, itemWidth, selectedId: 'story-3' }),
  { initialProps: { width: 1366, itemWidth: 280 } });
  const list = mockList(hook.result);
  await act(() => hook.result.current.registerTarget('story-3', selected.target)); await settleLayout();
  await act(() => selected.measurements.at(-1)?.succeed(822, 0, 240, 300));
  await hook.rerender({ width: 390, itemWidth: 200 }); await settleLayout();
  await act(() => selected.measurements.at(-1)?.succeed(618, 0, 168, 300));
  expect(list.scrollToOffset).toHaveBeenLastCalledWith({ offset: 414, animated: false });
});

test('arrow availability uses actual horizontal edges, not partial visibility of the final book', async () => {
  const hook = await renderHook(() => useStoryMapViewport(defaults));
  const list = mockList(hook.result);
  expect(hook.result.current.canScrollBack).toBe(false);
  expect(hook.result.current.canScrollForward).toBe(true);
  await act(() => { hook.result.current.onLayout(layout(390)); hook.result.current.onContentSizeChange(1000); });
  await act(() => hook.result.current.onScroll(scroll(500, 390, 1000)));
  expect(hook.result.current.canScrollBack).toBe(true);
  expect(hook.result.current.canScrollForward).toBe(true);
  await act(() => hook.result.current.scrollByBooks(1));
  expect(list.scrollToOffset).toHaveBeenLastCalledWith({ offset: 610, animated: false });
  expect(hook.result.current.canScrollForward).toBe(false);
  await act(() => hook.result.current.scrollByBooks(-10));
  expect(list.scrollToOffset).toHaveBeenLastCalledWith({ offset: 0, animated: false });
  expect(hook.result.current.canScrollBack).toBe(false);
});

test('direct book scrolling handles its stable ID, missing IDs, reduced-motion animation choice and short catalogs', async () => {
  const hook = await renderHook(() => useStoryMapViewport(defaults));
  const list = mockList(hook.result);
  await act(() => hook.result.current.scrollToStory('story-8', true));
  expect(list.scrollToOffset).toHaveBeenLastCalledWith({ offset: 1760, animated: true });
  await act(() => hook.result.current.scrollToStory('missing'));
  expect(list.scrollToOffset).toHaveBeenCalledTimes(1);
  await hook.unmount();
  const short = await renderHook(() => useStoryMapViewport({ ...defaults, entries: entries.slice(0, 1) }));
  expect(short.result.current.canScrollBack).toBe(false);
  expect(short.result.current.canScrollForward).toBe(false);
});
