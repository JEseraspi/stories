import { expect, jest, test } from '@jest/globals';
import { renderHook } from '@testing-library/react-native';
import * as Reanimated from 'react-native-reanimated';

import { useAmbientCycle } from '@/scenes/useAmbientCycle';

// Use the installed animation factories against a startup preference that stays
// reduced. Only the native shared-value adapter is mocked; frames run manually.
jest.mock('react-native-reanimated/src/ReducedMotion', () => ({
  ReducedMotionManager: { jsValue: true, uiValue: { value: true } },
  isReducedMotionEnabledInSystem: () => true,
}));
jest.mock('react-native-reanimated', () => {
  const adapter = jest.requireActual<typeof Reanimated>('react-native-reanimated/mock');
  const timing = jest.requireActual<{ withTiming: typeof Reanimated.withTiming }>(
    'react-native-reanimated/src/animation/timing');
  const repeat = jest.requireActual<{ withRepeat: typeof Reanimated.withRepeat }>(
    'react-native-reanimated/src/animation/repeat');
  return { ...adapter, withTiming: timing.withTiming, withRepeat: repeat.withRepeat };
});

type Cycle = {
  current: number;
  onStart: (animation: Cycle, value: number, timestamp: number, previous: Cycle | null) => void;
  onFrame: (animation: Cycle, timestamp: number) => boolean;
};

test('a fresh live motion permission loops despite a cached reduced startup preference, and disabling cancels it', async () => {
  const cachedDefault = Reanimated.withRepeat(Reanimated.withTiming(1, {
    duration: 4000, easing: Reanimated.Easing.linear,
  }), -1, false) as unknown as Cycle;
  cachedDefault.onStart(cachedDefault, 0, 0, null);
  expect(cachedDefault.onFrame(cachedDefault, 2000)).toBe(true);
  expect(cachedDefault.current).toBe(1);

  const cancel = jest.spyOn(Reanimated, 'cancelAnimation');
  const { result, rerender, unmount } = await renderHook(
    ({ enabled }: { enabled: boolean }) => useAmbientCycle(enabled, 4000, 'loop'),
    { initialProps: { enabled: false } },
  );
  expect(result.current.value).toBe(0);
  await rerender({ enabled: true });
  const running = result.current;
  const animation = running.value as unknown as Cycle;
  animation.onStart(animation, 0, 0, null);
  expect(animation.onFrame(animation, 2000)).toBe(false);
  expect(animation.current).toBeCloseTo(0.5);
  expect(animation.onFrame(animation, 4000)).toBe(false);
  expect(animation.onFrame(animation, 6000)).toBe(false);
  expect(animation.current).toBeCloseTo(0.5);
  await rerender({ enabled: false });
  expect(cancel).toHaveBeenCalledWith(running);
  expect(result.current.value).toBe(0);
  await rerender({ enabled: true });
  const resumed = result.current;
  await unmount();
  expect(cancel).toHaveBeenCalledWith(resumed);
});
