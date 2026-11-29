import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, AppState, type AppStateStatus, Pressable, Text, View } from 'react-native';
import * as Reanimated from 'react-native-reanimated';

import { PageTransitionProvider, pageTransitionDuration, pageTransitionStaticDuration, usePageTransition } from '@/providers/PageTransitionProvider';

let mockPathname = '/';
let mockGentleMotion = true;
jest.mock('expo-router', () => ({ usePathname: () => mockPathname }));
jest.mock('@/providers/SettingsProvider', () => ({
  useSettings: () => ({ settings: { gentleMotion: mockGentleMotion } }),
}));
jest.mock('@/ui/loading/PageLoadingScreen', () => ({
  PageLoadingScreen: ({ message }: { message: string }) => {
    const { Text } = require('react-native');
    return <Text accessibilityRole="status">{message}</Text>;
  },
}));

// The real shared-value object survives React renders; preserve that identity
// while keeping this test independent of native animation completion.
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

let changeMotion: (value: boolean) => void;
let changeApp: (value: AppStateStatus) => void;
const removeMotion = jest.fn();
const removeApp = jest.fn();

beforeEach(() => {
  jest.useFakeTimers();
  mockPathname = '/';
  mockGentleMotion = true;
  AppState.currentState = 'active';
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
  jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation((_type, callback) => {
    changeMotion = callback;
    return { remove: removeMotion };
  });
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, callback) => {
    changeApp = callback;
    return { remove: removeApp };
  });
});

afterEach(() => { jest.useRealTimers(); });

test('a real pathname change shows a bounded overlay and restores the existing page controls', async () => {
  const childPress = jest.fn();
  const view = await render(<PageTransitionProvider>
    <Pressable accessibilityRole="button" onPress={childPress}><Text>Page action</Text></Pressable>
  </PageTransitionProvider>);
  expect(screen.queryByTestId('page-transition')).toBeNull();
  expect(screen.getByRole('button', { name: 'Page action' })).toBeOnTheScreen();

  mockPathname = '/settings';
  await view.rerender(<PageTransitionProvider>
    <Pressable accessibilityRole="button" onPress={childPress}><Text>Page action</Text></Pressable>
  </PageTransitionProvider>);
  expect(screen.getByRole('status')).toHaveTextContent('Turning the page\u2026');
  expect(screen.queryByRole('button', { name: 'Page action' })).toBeNull();
  const retainedButton = screen.getByRole('button', { name: 'Page action', includeHiddenElements: true });
  expect(retainedButton.parent).toHaveProp('pointerEvents', 'none');
  expect(screen.getByTestId('page-transition')).toHaveProp('accessibilityViewIsModal', true);

  await act(() => jest.advanceTimersByTime(pageTransitionDuration - 1));
  expect(screen.getByTestId('page-transition')).toBeOnTheScreen();
  await act(() => jest.advanceTimersByTime(1));
  expect(screen.queryByTestId('page-transition')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Page action' }));
  expect(childPress).toHaveBeenCalledTimes(1);
});

test('superseding navigation cancels the old deadline and rejects an already queued stale callback', async () => {
  const timeout = jest.spyOn(globalThis, 'setTimeout');
  const page = () => <PageTransitionProvider><Text>Current page</Text></PageTransitionProvider>;
  const view = await render(page());
  mockPathname = '/settings';
  await view.rerender(page());
  const obsoleteCallback = timeout.mock.calls.find(([, delay]) => delay === pageTransitionDuration)?.[0];
  expect(typeof obsoleteCallback).toBe('function');

  await act(() => jest.advanceTimersByTime(400));
  mockPathname = '/story-map';
  await view.rerender(page());
  await act(() => { if (typeof obsoleteCallback === 'function') obsoleteCallback(); });
  expect(screen.getByTestId('page-transition')).toBeOnTheScreen();
  await act(() => jest.advanceTimersByTime(pageTransitionDuration - 1));
  expect(screen.getByTestId('page-transition')).toBeOnTheScreen();
  await act(() => jest.advanceTimersByTime(1));
  expect(screen.queryByTestId('page-transition')).toBeNull();
});

test('same-path renders and layout changes retain child state and do not extend the transition', async () => {
  const mounted = jest.fn();
  const disposed = jest.fn();
  function RetainedOwner({ wide }: { wide: boolean }) {
    const [visits, setVisits] = useState(0);
    useEffect(() => { mounted(); return () => { disposed(); }; }, []);
    return <View><Text>{wide ? 'Wide layout' : 'Compact layout'}</Text>
      <Pressable accessibilityRole="button" onPress={() => setVisits(current => current + 1)}>
        <Text>Visits: {visits}</Text>
      </Pressable></View>;
  }
  const view = await render(<PageTransitionProvider><RetainedOwner wide={false} /></PageTransitionProvider>);
  await fireEvent.press(screen.getByRole('button', { name: 'Visits: 0' }));
  await view.rerender(<PageTransitionProvider><RetainedOwner wide /></PageTransitionProvider>);
  expect(screen.queryByTestId('page-transition')).toBeNull();
  expect(screen.getByText('Wide layout')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Visits: 1' })).toBeOnTheScreen();

  mockPathname = '/settings';
  await view.rerender(<PageTransitionProvider><RetainedOwner wide /></PageTransitionProvider>);
  await act(() => jest.advanceTimersByTime(400));
  await view.rerender(<PageTransitionProvider><RetainedOwner wide={false} /></PageTransitionProvider>);
  expect(screen.getByText('Visits: 1', { includeHiddenElements: true })).toBeTruthy();
  await act(() => jest.advanceTimersByTime(pageTransitionDuration - 400));
  expect(screen.queryByTestId('page-transition')).toBeNull();
  expect(screen.getByRole('button', { name: 'Visits: 1' })).toBeOnTheScreen();
  expect(mounted).toHaveBeenCalledTimes(1);
  expect(disposed).not.toHaveBeenCalled();
});

test('OS reduced motion shows a bounded static transition and enabling motion does not replay it', async () => {
  const timing = jest.spyOn(Reanimated, 'withTiming');
  const delay = jest.spyOn(Reanimated, 'withDelay');
  const page = () => <PageTransitionProvider><Text>Page</Text></PageTransitionProvider>;
  const view = await render(page());
  await act(() => changeMotion(true));
  mockPathname = '/settings';
  await view.rerender(page());
  expect(screen.getByTestId('page-transition')).toHaveStyle({ opacity: 1 });
  expect(timing).not.toHaveBeenCalled();
  expect(delay).not.toHaveBeenCalled();
  await act(() => jest.advanceTimersByTime(pageTransitionStaticDuration - 1));
  expect(screen.getByTestId('page-transition')).toBeOnTheScreen();
  await act(() => jest.advanceTimersByTime(1));
  expect(screen.queryByTestId('page-transition')).toBeNull();
  await act(() => changeMotion(false));
  expect(screen.queryByTestId('page-transition')).toBeNull();
  mockPathname = '/story-map';
  await view.rerender(page());
  expect(screen.getByTestId('page-transition')).toBeOnTheScreen();
  await act(() => changeMotion(true));
  expect(screen.getByTestId('page-transition')).toHaveStyle({ opacity: 1 });
  await act(() => jest.advanceTimersByTime(pageTransitionStaticDuration));
  expect(screen.queryByTestId('page-transition')).toBeNull();
  await act(() => changeMotion(false));
  expect(screen.queryByTestId('page-transition')).toBeNull();
});

test('Gentle motion off retains a brief static presentation and settles active animations', async () => {
  mockGentleMotion = false;
  const page = () => <PageTransitionProvider><Text>Page</Text></PageTransitionProvider>;
  const view = await render(page());
  mockPathname = '/settings';
  await view.rerender(page());
  expect(screen.getByTestId('page-transition')).toHaveStyle({ opacity: 1 });
  await act(() => jest.advanceTimersByTime(pageTransitionStaticDuration));
  expect(screen.queryByTestId('page-transition')).toBeNull();
  mockGentleMotion = true;
  await view.rerender(page());
  expect(screen.queryByTestId('page-transition')).toBeNull();
  mockPathname = '/story-map';
  await view.rerender(page());
  expect(screen.getByTestId('page-transition')).toBeOnTheScreen();
  mockGentleMotion = false;
  await view.rerender(page());
  expect(screen.getByTestId('page-transition')).toHaveStyle({ opacity: 1 });
  await act(() => jest.advanceTimersByTime(pageTransitionStaticDuration));
  expect(screen.queryByTestId('page-transition')).toBeNull();
});

test('live motion approval controls the fade rather than Reanimated startup preference', async () => {
  const timing = jest.spyOn(Reanimated, 'withTiming');
  const delay = jest.spyOn(Reanimated, 'withDelay');
  const page = () => <PageTransitionProvider><Text>Page</Text></PageTransitionProvider>;
  const view = await render(page());
  await act(() => changeMotion(true));
  await act(() => changeMotion(false));
  mockPathname = '/settings';
  await view.rerender(page());
  expect(screen.getByTestId('page-transition')).toHaveStyle({ opacity: 1 });
  expect(timing).toHaveBeenLastCalledWith(0, { duration: 150, reduceMotion: Reanimated.ReduceMotion.Never });
  expect(delay.mock.calls.at(-1)?.[0]).toBe(pageTransitionDuration - 150);
  expect(delay.mock.calls.at(-1)?.[2]).toBe(Reanimated.ReduceMotion.Never);
});

test('an explicit screen change can show the loader without changing the pathname', async () => {
  function LocalScreen() {
    const showTransition = usePageTransition();
    return <Pressable accessibilityRole="button" onPress={showTransition}><Text>Change welcome screen</Text></Pressable>;
  }
  await render(<PageTransitionProvider><LocalScreen /></PageTransitionProvider>);
  expect(screen.queryByTestId('page-transition')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Change welcome screen' }));
  expect(screen.getByRole('status')).toHaveTextContent('Turning the page\u2026');
  await act(() => jest.advanceTimersByTime(pageTransitionDuration));
  expect(screen.queryByTestId('page-transition')).toBeNull();
  expect(screen.getByRole('button', { name: 'Change welcome screen' })).toBeOnTheScreen();
});

test('backgrounding clears a transition and foregrounding does not replay it', async () => {
  const page = () => <PageTransitionProvider><Text>Page</Text></PageTransitionProvider>;
  const view = await render(page());
  mockPathname = '/settings';
  await view.rerender(page());
  expect(screen.getByTestId('page-transition')).toBeOnTheScreen();
  await act(() => changeApp('background'));
  expect(screen.queryByTestId('page-transition')).toBeNull();
  await act(() => changeApp('active'));
  expect(screen.queryByTestId('page-transition')).toBeNull();
});

test('unmount cancels the presentation deadline, animation, and lifecycle subscriptions', async () => {
  const timeout = jest.spyOn(globalThis, 'setTimeout');
  const clear = jest.spyOn(globalThis, 'clearTimeout');
  const cancel = jest.spyOn(Reanimated, 'cancelAnimation');
  const page = () => <PageTransitionProvider><Text>Page</Text></PageTransitionProvider>;
  const view = await render(page());
  mockPathname = '/settings';
  await view.rerender(page());
  const timerIndex = timeout.mock.calls.findIndex(([, delay]) => delay === pageTransitionDuration);
  expect(timerIndex).toBeGreaterThanOrEqual(0);
  const timer = timeout.mock.results[timerIndex]?.value as ReturnType<typeof setTimeout>;
  await view.unmount();
  expect(clear).toHaveBeenCalledWith(timer);
  expect(cancel).toHaveBeenCalled();
  expect(removeMotion).toHaveBeenCalledTimes(1);
  expect(removeApp).toHaveBeenCalledTimes(1);
  await act(() => jest.advanceTimersByTime(pageTransitionDuration));
  expect(screen.queryByTestId('page-transition')).toBeNull();
});

