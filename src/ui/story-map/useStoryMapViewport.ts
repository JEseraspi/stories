import { type ComponentRef, useCallback, useLayoutEffect, useRef, useState } from 'react';
import type { FlatList, FlatListProps, LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

import { getStoryMapViewportAnchor, getStoryMapViewportOffset,
  type StoryMapTargetRect, type StoryMapViewportAnchor } from '@/layout/storyMapViewport';

import type { MapPressable } from './MapPressable';

type Target = ComponentRef<typeof MapPressable>;
type PendingAnchor = StoryMapViewportAnchor | 'start' | null;
const RESTORE_QUIET_MS = 200;

/** Horizontal position belongs to a story ID; layout replacement does not replace selection. */
export function useStoryMapViewport<T extends { storyId: string }>({ entries, revision, width, selectedId,
  itemWidth, padding = 0, gap = 0 }: {
  entries: readonly T[]; revision: string; width: number; selectedId: string | null;
  itemWidth: number; padding?: number; gap?: number;
}) {
  const listRef = useRef<FlatList<T>>(null);
  const targets = useRef(new Map<string, Target>());
  const [edges, setEdges] = useState({ canScrollBack: false,
    canScrollForward: entries.length > 0 && entries.length * itemWidth - gap + padding * 2 > width + 1 });
  const current = useRef({ entries, revision, width, selectedId, itemWidth, padding, gap, scrollX: 0,
    measuredWidth: null as number | null,
    contentWidth: Math.max(0, entries.length * itemWidth - (entries.length ? gap : 0) + padding * 2),
    rects: new Map<string, StoryMapTargetRect>(), pending: null as PendingAnchor,
    epoch: 0, request: 0, frame: null as number | null, active: true, indexAttempts: 0,
    restored: false, settleRequest: 0, settleTimer: null as ReturnType<typeof setTimeout> | null,
  });
  const updateEdges = useCallback(() => {
    const state = current.current;
    const viewport = state.measuredWidth ?? state.width;
    const next = { canScrollBack: state.scrollX > 1,
      canScrollForward: state.entries.length > 0 && state.scrollX + viewport < state.contentWidth - 1 };
    setEdges(previous => previous.canScrollBack === next.canScrollBack
      && previous.canScrollForward === next.canScrollForward ? previous : next);
  }, []);
  const clampOffset = useCallback((offset: number) => {
    const state = current.current;
    return Math.max(0, Math.min(offset, Math.max(0, state.contentWidth - (state.measuredWidth ?? state.width))));
  }, []);
  const settleRestoration = useCallback((arm = true) => {
    const state = current.current;
    if (state.settleTimer !== null) clearTimeout(state.settleTimer);
    state.settleTimer = null;
    const request = ++state.settleRequest;
    const epoch = state.epoch;
    const anchor = state.pending;
    if (!arm || !state.restored || !anchor) return;
    state.settleTimer = setTimeout(() => {
      if (!state.active || state.epoch !== epoch || state.settleRequest !== request || state.pending !== anchor) return;
      state.pending = null; state.restored = false; state.settleTimer = null;
    }, RESTORE_QUIET_MS);
  }, []);
  const measure = useCallback(() => {
    const state = current.current;
    const list = listRef.current;
    const relativeTo = list?.getNativeScrollRef()?.getInnerViewRef?.();
    if (!list || !relativeTo) return;
    if (state.pending === 'start') {
      state.pending = null; state.scrollX = 0;
      list.scrollToOffset({ offset: 0, animated: false }); updateEdges();
    }
    const pending = state.pending;
    if (pending && !targets.current.has(pending.storyId) && state.indexAttempts < 4) {
      const index = state.entries.findIndex(entry => entry.storyId === pending.storyId);
      if (index >= 0) {
        state.indexAttempts += 1;
        list.scrollToIndex({ index, viewOffset: state.padding, animated: false });
      } else state.pending = null;
    }
    const epoch = state.epoch;
    const request = ++state.request;
    for (const [storyId, target] of targets.current) {
      target.measureLayout(relativeTo, (x, _y, targetWidth, targetHeight) => {
        if (!state.active || state.epoch !== epoch || state.request !== request
          || targets.current.get(storyId) !== target || !Number.isFinite(x)
          || !Number.isFinite(targetWidth) || targetWidth <= 0 || targetHeight <= 0) return;
        const rect = { x, width: targetWidth };
        state.rects.set(storyId, rect);
        const anchor = state.pending;
        if (!anchor || anchor === 'start' || anchor.storyId !== storyId) return;
        const offset = getStoryMapViewportOffset(anchor, rect, state.padding, state.measuredWidth ?? state.width);
        if (offset === null) return;
        const clamped = clampOffset(offset);
        if (!state.restored || Math.abs(state.scrollX - clamped) > 0.5) {
          state.scrollX = clamped; list.scrollToOffset({ offset: clamped, animated: false }); updateEdges();
        }
        state.restored = true; settleRestoration();
      }, () => { /* A mounted cell or subsequent content layout retries measurement. */ });
    }
  }, [clampOffset, settleRestoration, updateEdges]);
  const schedule = useCallback(() => {
    const state = current.current;
    if (!state.active) return;
    settleRestoration(false);
    if (state.frame !== null) return;
    state.frame = requestAnimationFrame(() => {
      state.frame = requestAnimationFrame(() => {
        state.frame = null;
        if (state.active) measure();
      });
    });
  }, [measure, settleRestoration]);

  useLayoutEffect(() => {
    const state = current.current;
    state.active = true;
    if (state.revision !== revision || state.itemWidth !== itemWidth || state.width !== width
      || state.padding !== padding || state.gap !== gap || state.entries !== entries) {
      state.pending ??= getStoryMapViewportAnchor({ ...state, width: state.measuredWidth ?? state.width }) ?? 'start';
      state.rects.clear(); state.indexAttempts = 0; state.restored = false;
      state.measuredWidth = null;
      state.contentWidth = Math.max(0, entries.length * itemWidth - (entries.length ? gap : 0) + padding * 2);
    }
    state.entries = entries; state.revision = revision; state.width = width;
    state.itemWidth = itemWidth; state.padding = padding; state.gap = gap; state.selectedId = selectedId;
    updateEdges(); schedule();
    return () => {
      state.active = false; state.epoch += 1; state.settleRequest += 1;
      if (state.settleTimer !== null) clearTimeout(state.settleTimer);
      state.settleTimer = null;
      if (state.frame !== null) cancelAnimationFrame(state.frame);
      state.frame = null;
    };
  }, [entries, gap, itemWidth, padding, revision, schedule, selectedId, updateEdges, width]);

  const registerTarget = useCallback((storyId: string, target: Target | null) => {
    if (target) targets.current.set(storyId, target); else targets.current.delete(storyId);
    schedule();
  }, [schedule]);
  const onScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const state = current.current;
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    if (Number.isFinite(contentOffset.x)) state.scrollX = Math.max(0, contentOffset.x);
    if (Number.isFinite(contentSize?.width) && contentSize.width > 0) state.contentWidth = contentSize.width;
    if (Number.isFinite(layoutMeasurement?.width) && layoutMeasurement.width > 0) state.measuredWidth = layoutMeasurement.width;
    updateEdges();
  }, [updateEdges]);
  const onScrollBeginDrag = useCallback(() => {
    const state = current.current;
    state.pending = null; state.restored = false; state.settleRequest += 1;
    if (state.settleTimer !== null) clearTimeout(state.settleTimer);
    state.settleTimer = null;
  }, []);
  const onLayout = useCallback((event: LayoutChangeEvent) => {
    const measuredWidth = event.nativeEvent.layout.width;
    if (Number.isFinite(measuredWidth) && measuredWidth > 0) current.current.measuredWidth = measuredWidth;
    updateEdges(); schedule();
  }, [schedule, updateEdges]);
  const onContentSizeChange = useCallback((contentWidth?: number) => {
    if (contentWidth !== undefined && Number.isFinite(contentWidth) && contentWidth >= 0) current.current.contentWidth = contentWidth;
    updateEdges(); schedule();
  }, [schedule, updateEdges]);
  const onScrollToIndexFailed: NonNullable<FlatListProps<T>['onScrollToIndexFailed']> = useCallback(({ index }) => {
    const state = current.current;
    if (!state.active) return;
    const offset = clampOffset(index * state.itemWidth);
    state.scrollX = offset; listRef.current?.scrollToOffset({ offset, animated: false });
    updateEdges(); schedule();
  }, [clampOffset, schedule, updateEdges]);
  const scrollToStory = useCallback((storyId: string, animated = false) => {
    const state = current.current;
    const index = state.entries.findIndex(entry => entry.storyId === storyId);
    if (!state.active || index < 0) return;
    onScrollBeginDrag();
    const offset = clampOffset(index * state.itemWidth);
    state.scrollX = offset; listRef.current?.scrollToOffset({ offset, animated }); updateEdges();
  }, [clampOffset, onScrollBeginDrag, updateEdges]);
  const scrollByBooks = useCallback((delta: number, animated = false) => {
    const state = current.current;
    if (!state.active || !Number.isFinite(delta)) return;
    onScrollBeginDrag();
    const offset = clampOffset(state.scrollX + delta * state.itemWidth);
    state.scrollX = offset; listRef.current?.scrollToOffset({ offset, animated }); updateEdges();
  }, [clampOffset, onScrollBeginDrag, updateEdges]);

  return { listRef, registerTarget, onScroll, onScrollBeginDrag, onLayout, onContentSizeChange,
    onScrollToIndexFailed, scrollToStory, scrollByBooks, ...edges };
}
