import { beforeEach, expect, jest, test } from '@jest/globals';
import { renderHook } from '@testing-library/react-native';
import * as Reanimated from 'react-native-reanimated';

import type { BibiBellaSceneProps } from '@/scenes/BibiBellaScene.types';
import { useAmbientCycle } from '@/scenes/useAmbientCycle';
import { useBibiBellaMotion } from '@/scenes/useBibiBellaMotion';
import { useSceneActivity } from '@/scenes/useSceneActivity';

// The installed Jest adapter recreates shared-value objects per render. Native
// shared values retain identity, which is essential to lifecycle dependencies.
jest.mock('react-native-reanimated', () => {
  const adapter = jest.requireActual<typeof Reanimated>('react-native-reanimated/mock');
  const React = jest.requireActual<typeof import('react')>('react');
  return { ...adapter, useSharedValue: function useSharedValue(initialValue: number) {
    const value = React.useRef(initialValue);
    return React.useMemo(() => ({
      get value() { return value.current; }, set value(next: number) { value.current = next; },
      get: () => value.current, set: (next: number) => { value.current = next; },
    }), [value]);
  } };
});
jest.mock('@/scenes/useSceneActivity', () => ({ useSceneActivity: jest.fn() }));
jest.mock('@/scenes/useAmbientCycle', () => ({ useAmbientCycle: jest.fn(() => {
  const { useSharedValue } = jest.requireMock<typeof Reanimated>('react-native-reanimated');
  return useSharedValue(0);
}) }));

const initial: BibiBellaSceneProps = { sceneId: 'daisy-garden', phase: 'awaiting_input',
  active: true, gentleMotion: true, width: 820, height: 540 };

beforeEach(() => {
  jest.mocked(useSceneActivity).mockImplementation((active, gentleMotion) => ({
    motionEnabled: active && gentleMotion, foreground: active,
  }));
});

test('a committed choice animates in read-together ready_next without depending on feedback', async () => {
  const timing = jest.spyOn(Reanimated, 'withTiming');
  const { result, rerender } = await renderHook(useBibiBellaMotion, { initialProps: initial });
  expect(timing).not.toHaveBeenCalled();
  await rerender({ ...initial, selectedChoiceId: 'wave', phase: 'ready_next', reactionKey: 'run-a:hello' });
  expect(timing).toHaveBeenCalledTimes(1);
  expect(timing).toHaveBeenCalledWith(1, expect.objectContaining({ duration: 2200,
    reduceMotion: Reanimated.ReduceMotion.Never }));
  expect(result.current.reaction.value).toBe(1);
});

test('phase changes, narration replay and reflow do not restart or cancel a running reaction', async () => {
  const timing = jest.spyOn(Reanimated, 'withTiming');
  const cancel = jest.spyOn(Reanimated, 'cancelAnimation');
  const { result, rerender } = await renderHook(useBibiBellaMotion, { initialProps: initial });
  const selected = { ...initial, selectedChoiceId: 'wave', reactionKey: 'run-a:hello', phase: 'feedback' };
  await rerender(selected);
  const reaction = result.current.reaction;
  timing.mockClear(); cancel.mockClear();
  await rerender({ ...selected, phase: 'ready_next', width: 1000, height: 400 });
  await rerender({ ...selected, phase: 'narrating', width: 1000, height: 400 });
  await rerender({ ...selected, phase: 'ready_next' });
  expect(timing).not.toHaveBeenCalled();
  expect(cancel).not.toHaveBeenCalledWith(reaction);
});

test('restored selections and mounting a different selected scene remain delivered', async () => {
  const timing = jest.spyOn(Reanimated, 'withTiming');
  const { result, rerender } = await renderHook(useBibiBellaMotion, {
    initialProps: { ...initial, selectedChoiceId: 'wave', phase: 'feedback', reactionKey: 'run-a:hello' },
  });
  expect(timing).not.toHaveBeenCalled();
  expect(result.current.reaction.value).toBe(1);
  await rerender({ ...initial, sceneId: 'dewdrop', selectedChoiceId: 'leaf-cup',
    phase: 'feedback', reactionKey: 'run-a:drink' });
  expect(timing).toHaveBeenCalledTimes(1);
  expect(timing).toHaveBeenCalledWith(1, expect.objectContaining({ duration: 720 }));
});

test('scene entrance runs once across reflow, new choices, pause and motion preference changes', async () => {
  const timing = jest.spyOn(Reanimated, 'withTiming');
  const { result, rerender } = await renderHook(useBibiBellaMotion, { initialProps: initial });
  const nextScene = { ...initial, sceneId: 'dewdrop' };
  await rerender(nextScene);
  expect(timing).toHaveBeenCalledTimes(1);
  expect(timing).toHaveBeenCalledWith(1, expect.objectContaining({ duration: 720 }));
  await rerender({ ...nextScene, width: 640 });
  expect(timing).toHaveBeenCalledTimes(1);
  await rerender({ ...nextScene, active: false });
  expect(result.current.entrance.value).toBe(1);
  await rerender({ ...nextScene, gentleMotion: false });
  await rerender(nextScene);
  expect(timing).toHaveBeenCalledTimes(1);
  await rerender({ ...nextScene, selectedChoiceId: 'leaf-cup', phase: 'ready_next' });
  expect(timing).toHaveBeenCalledTimes(2);
  expect(timing.mock.calls.filter(([, config]) => config?.duration === 720)).toHaveLength(1);
});

test('motion-off choices and scene changes settle immediately and stay consumed when enabled', async () => {
  const timing = jest.spyOn(Reanimated, 'withTiming');
  const { result, rerender } = await renderHook(useBibiBellaMotion, {
    initialProps: { ...initial, gentleMotion: false },
  });
  const selected = { ...initial, selectedChoiceId: 'buzz', phase: 'ready_next', gentleMotion: false };
  await rerender(selected);
  expect(result.current.reaction.value).toBe(1);
  await rerender({ ...selected, gentleMotion: true });
  await rerender({ ...initial, sceneId: 'evening-path', active: false });
  await rerender({ ...initial, sceneId: 'evening-path', selectedChoiceId: 'flutter', active: false });
  await rerender({ ...initial, sceneId: 'evening-path', selectedChoiceId: 'flutter' });
  expect(timing).not.toHaveBeenCalled();
  expect(result.current.entrance.value).toBe(1);
  expect(result.current.reaction.value).toBe(1);
});

test('interruptions cancel visual work without replay on resume and unmount cancels both one-shots', async () => {
  const timing = jest.spyOn(Reanimated, 'withTiming');
  const cancel = jest.spyOn(Reanimated, 'cancelAnimation');
  const { result, rerender, unmount } = await renderHook(useBibiBellaMotion, { initialProps: initial });
  const selected = { ...initial, selectedChoiceId: 'buzz', phase: 'feedback' };
  await rerender(selected);
  const { reaction, entrance } = result.current;
  expect(timing).toHaveBeenCalledTimes(1);
  cancel.mockClear();
  await rerender({ ...selected, active: false });
  expect(cancel).toHaveBeenCalledWith(reaction);
  expect(result.current.reaction.value).toBe(1);
  await rerender(selected);
  expect(timing).toHaveBeenCalledTimes(1);
  cancel.mockClear();
  await unmount();
  expect(cancel).toHaveBeenCalledWith(reaction);
  expect(cancel).toHaveBeenCalledWith(entrance);
});

test('a new run can repeat the same semantic choice with its own occurrence key', async () => {
  const timing = jest.spyOn(Reanimated, 'withTiming');
  const { rerender } = await renderHook(useBibiBellaMotion, { initialProps: initial });
  const selected = { ...initial, selectedChoiceId: 'wave', phase: 'ready_next', reactionKey: 'run-a:hello' };
  await rerender(selected);
  await rerender({ ...selected, reactionKey: 'run-b:hello' });
  expect(timing).toHaveBeenCalledTimes(2);
});

test('blink, breathing and drift clocks share the effective activity gate', async () => {
  const { result, rerender } = await renderHook(useBibiBellaMotion, { initialProps: initial });
  expect(useAmbientCycle).toHaveBeenCalledWith(true, 8200, 'loop');
  expect(useAmbientCycle).toHaveBeenCalledWith(true, 5200, 'loop');
  expect(useAmbientCycle).toHaveBeenCalledWith(true, 24000, 'loop');
  jest.mocked(useSceneActivity).mockReturnValue({ motionEnabled: false, foreground: true });
  await rerender(initial);
  expect(result.current.motionEnabled).toBe(false);
  expect(useAmbientCycle).toHaveBeenCalledWith(false, 8200, 'loop');
  expect(useAmbientCycle).toHaveBeenCalledWith(false, 5200, 'loop');
  expect(useAmbientCycle).toHaveBeenCalledWith(false, 24000, 'loop');
});
