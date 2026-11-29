import { expect, jest, test } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';
import { AccessibilityInfo, AppState, type AppStateStatus } from 'react-native';

import { useSceneActivity } from '@/scenes/useSceneActivity';

test('motion responds to OS changes, lifecycle, route visibility, and Gentle motion', async () => {
  AppState.currentState = 'active';
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
  let changeMotion: (value: boolean) => void = () => {};
  let changeApp: (value: AppStateStatus) => void = () => {};
  const removeMotion = jest.fn();
  const removeApp = jest.fn();
  jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation((_type, callback) => {
    changeMotion = callback;
    return { remove: removeMotion };
  });
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, callback) => {
    changeApp = callback;
    return { remove: removeApp };
  });
  const { result, rerender, unmount } = await renderHook(
    ({ enabled, gentle }: { enabled: boolean; gentle: boolean }) => useSceneActivity(enabled, gentle),
    { initialProps: { enabled: true, gentle: true } },
  );
  expect(result.current.motionEnabled).toBe(true);
  await act(() => changeMotion(true));
  expect(result.current.motionEnabled).toBe(false);
  await act(() => changeMotion(false));
  expect(result.current.motionEnabled).toBe(true);
  await act(() => changeApp('background'));
  expect(result.current.motionEnabled).toBe(false);
  await act(() => changeApp('active'));
  expect(result.current.motionEnabled).toBe(true);
  await rerender({ enabled: false, gentle: true });
  expect(result.current.motionEnabled).toBe(false);
  await rerender({ enabled: true, gentle: false });
  expect(result.current.motionEnabled).toBe(false);
  await unmount();
  expect(removeMotion).toHaveBeenCalledTimes(1);
  expect(removeApp).toHaveBeenCalledTimes(1);
});

test('a late initial OS query cannot overwrite a newer preference event', async () => {
  AppState.currentState = 'active';
  let resolveQuery: (value: boolean) => void = () => {};
  let changeMotion: (value: boolean) => void = () => {};
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockReturnValue(
    new Promise(resolve => { resolveQuery = resolve; }),
  );
  jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation((_type, callback) => {
    changeMotion = callback;
    return { remove: jest.fn() };
  });
  const { result } = await renderHook(() => useSceneActivity(true, true));
  expect(result.current.motionEnabled).toBe(false);
  await act(() => changeMotion(true));
  await act(() => resolveQuery(false));
  expect(result.current.motionEnabled).toBe(false);
});
