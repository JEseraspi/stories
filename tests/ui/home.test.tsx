import { beforeEach, expect, jest, test } from '@jest/globals';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import { AccessibilityInfo, AppState, BackHandler, Dimensions } from 'react-native';

import { useSceneMeasurements } from '@/layout/useSceneMeasurements';
import { HomeScene } from '@/scenes/HomeScene';
import { HomePanelFrame } from '@/scenes/HomePanelFrame';
import { HomeButton } from '@/ui/home/HomeButton';
import { HomeScreen } from '@/ui/home/HomeScreen';
import { WelcomeMusicControl } from '@/ui/audio/WelcomeMusicControl';

jest.mock('@/scenes/HomeScene', () => ({ HomeScene: jest.fn(() => null) }));
jest.mock('@/layout/useSceneMeasurements', () => ({ useSceneMeasurements: jest.fn(() => null) }));
jest.mock('@/scenes/HomePanelFrame', () => ({ HomePanelFrame: jest.fn(() => null) }));
jest.mock('@/ui/home/HomeButton', () => {
  const actual = jest.requireActual<typeof import('@/ui/home/HomeButton')>('@/ui/home/HomeButton');
  return { ...actual, HomeButton: jest.fn(actual.HomeButton) };
});
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 44, bottom: 34, left: 0, right: 0 }),
}));

beforeEach(() => {
  AppState.currentState = 'active';
  jest.mocked(useSceneMeasurements).mockReturnValue(null);
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
});

test('welcome supports a real nickname and the generic fallback', async () => {
  await render(<HomeScreen />);
  expect(screen.getByText('Welcome, little explorer')).toBeOnTheScreen();
  await screen.rerender(<HomeScreen nickname="  María-José  " />);
  expect(screen.getByText('Welcome back, María-José')).toBeOnTheScreen();
});

test('Play opens the map callback, without automatically opening any story', async () => {
  const openMap = jest.fn();
  const openSettings = jest.fn();
  await render(<HomeScreen onOpenStoryMap={openMap} onOpenSettings={openSettings} />);
  expect(openMap).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: 'Play game' }));
  expect(openMap).toHaveBeenCalledTimes(1);
  expect(openSettings).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: 'Settings' }));
  expect(openSettings).toHaveBeenCalledTimes(1);
});

test('unimplemented destinations explain availability and return Home', async () => {
  await render(<HomeScreen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Play game' }));
  expect(screen.getByText('Your stories are coming soon.')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Play game' })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Back to Home' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Settings' }));
  expect(screen.getByText('Settings will be available soon.')).toBeOnTheScreen();
});

test('exit is deliberate, cancellable, and Goodnight stops motion until caregiver return', async () => {
  const restingChanged = jest.fn();
  await render(<HomeScreen nickname="Mia" onRestingChange={restingChanged} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Exit game' }));
  expect(screen.getByRole('header', { name: 'Ready to say goodnight?' })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Keep playing' }));
  expect(restingChanged).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Play game' })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Exit game' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Goodnight' }));
  expect(restingChanged.mock.calls).toEqual([[true]]);
  expect(screen.getByText('Goodnight, Mia.')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Play game' })).toBeNull();
  await screen.rerender(<HomeScreen nickname="Mia" active={false} onRestingChange={restingChanged} />);
  expect(screen.getByText('Goodnight, Mia.')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Grown ups: return Home' }));
  expect(restingChanged.mock.calls).toEqual([[true], [false]]);
  expect(screen.getByRole('button', { name: 'Play game' })).toBeOnTheScreen();
});

test('music stays inside the background through reflow, hides behind dialogs and inactive routes, and is absent at Goodnight', async () => {
  const toggle = jest.fn();
  const music = <WelcomeMusicControl status="playing" onPress={toggle} />;
  Dimensions.set({ window: { width: 844, height: 390, scale: 3, fontScale: 1 } });
  await render(<HomeScreen musicControl={music} />);
  const dock = screen.getByTestId('home-music-dock');
  expect(within(dock).getByRole('button', { name: 'Mute music' })).toBeOnTheScreen();
  expect(within(screen.getByTestId('home-composition')).getByTestId('home-music-dock')).toBe(dock);
  expect(dock).toHaveStyle({ position: 'absolute', bottom: 42, left: 20 });
  expect(within(screen.getByTestId('home-menu-panel')).queryByRole('button', { name: 'Mute music' })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Mute music' }));
  expect(toggle).toHaveBeenCalledTimes(1);
  await act(() => Dimensions.set({ window: { width: 900, height: 480, scale: 2, fontScale: 2 } }));
  await fireEvent.press(within(screen.getByTestId('home-composition')).getByRole('button', { name: 'Mute music' }));
  await screen.rerender(<HomeScreen musicControl={music} active={false} />);
  expect(screen.queryByRole('button', { name: 'Mute music' })).toBeNull();
  await screen.rerender(<HomeScreen musicControl={music} />);
  expect(screen.getByRole('button', { name: 'Mute music' })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Exit game' }));
  expect(screen.queryByRole('button', { name: 'Mute music' })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Keep playing' }));
  expect(screen.getByRole('button', { name: 'Mute music' })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Exit game' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Goodnight' }));
  expect(screen.queryByTestId('home-music-dock')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Mute music' })).toBeNull();
  expect(toggle).toHaveBeenCalledTimes(2);
});

test('Android back asks to end the session instead of closing the app', async () => {
  const subscribe = jest.spyOn(BackHandler, 'addEventListener');
  await render(<HomeScreen />);
  const handler = subscribe.mock.calls.find(call => call[0] === 'hardwareBackPress')?.[1];
  expect(handler).toBeDefined();
  await act(() => { expect(handler?.({ type: 'hardwareBackPress', timeStamp: 0 })).toBe(true); });
  expect(screen.getByText('Ready to say goodnight?')).toBeOnTheScreen();
});

test('Gentle motion off retains all actions and static scenery', async () => {
  await render(<HomeScreen gentleMotion={false} />);
  expect(jest.mocked(HomeScene).mock.lastCall?.[0].motionEnabled).toBe(false);
  await fireEvent.press(screen.getByRole('button', { name: 'Exit game' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Goodnight' }));
  expect(screen.getByText('Goodnight, little explorer.')).toBeOnTheScreen();
});

test('resize and large text preserve an open confirmation instead of selecting Goodnight', async () => {
  Dimensions.set({ window: { width: 844, height: 390, scale: 3, fontScale: 1 } });
  await render(<HomeScreen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Exit game' }));
  await act(() => Dimensions.set({ window: { width: 900, height: 480, scale: 2, fontScale: 2 } }));
  expect(screen.getByText('Ready to say goodnight?')).toBeOnTheScreen();
  expect(screen.queryByText('Goodnight, little explorer.')).toBeNull();
  expect(screen.getByTestId('home-interface', { includeHiddenElements: true })).toHaveStyle({ alignItems: 'flex-end' });
  await fireEvent.press(screen.getByRole('button', { name: 'Keep playing' }));
  expect(screen.getByRole('button', { name: 'Play game' })).toBeOnTheScreen();
});

test('a held button moved by reflow needs a fresh tap; accessibility activation still works', async () => {
  const press = jest.fn();
  await render(<HomeButton label="Play game" icon="play" motionEnabled={false}
    layoutRevision="small-landscape" onPress={press} />);
  await fireEvent(screen.getByRole('button'), 'pressIn');
  await screen.rerender(<HomeButton label="Play game" icon="play" motionEnabled={false}
    layoutRevision="large-landscape" onPress={press} />);
  await fireEvent(screen.getByRole('button'), 'pressOut');
  await fireEvent.press(screen.getByRole('button'));
  expect(press).not.toHaveBeenCalled();
  // A screen-reader activation can deliver onPress without a touch pressIn.
  await fireEvent.press(screen.getByRole('button'));
  expect(press).toHaveBeenCalledTimes(1);
});

test('the decorative frame follows measured panel content through short landscape and large-text reflow', async () => {
  Dimensions.set({ window: { width: 900, height: 480, scale: 2, fontScale: 1 } });
  await render(<HomeScreen />);
  await fireEvent(screen.getByTestId('home-menu-panel'), 'layout', {
    nativeEvent: { layout: { x: 0, y: 0, width: 387, height: 630 } },
  });
  expect(jest.mocked(HomePanelFrame).mock.lastCall?.[0]).toMatchObject({ width: 387, height: 630 });
  await act(() => Dimensions.set({ window: { width: 844, height: 390, scale: 3, fontScale: 2 } }));
  await fireEvent(screen.getByTestId('home-menu-panel'), 'layout', {
    nativeEvent: { layout: { x: 0, y: 0, width: 346, height: 1120 } },
  });
  expect(jest.mocked(HomePanelFrame).mock.lastCall?.[0]).toMatchObject({ width: 346, height: 1120 });
  expect(screen.getByRole('button', { name: 'Play game' })).toBeOnTheScreen();
});

test('Home forwards fresh scene measurements and protects all scenery while resize measurements are pending', async () => {
  Dimensions.set({ window: { width: 844, height: 390, scale: 3, fontScale: 1 } });
  await render(<HomeScreen />);
  const scenery = () => jest.mocked(HomeScene).mock.lastCall?.[0];
  expect(scenery()?.protectedAreas).toEqual([{ x: 0, y: 0, width: 844, height: 390 }]);
  expect(jest.mocked(useSceneMeasurements).mock.lastCall?.[1]).toHaveLength(2);
  const phoneGuards = [
    { x: 61, y: 107, width: 280, height: 160 },
    { x: 93, y: 283, width: 210, height: 48 },
    { x: 30, y: 405, width: 340, height: 232 },
  ];
  jest.mocked(useSceneMeasurements).mockReturnValue(phoneGuards);
  await screen.rerender(<HomeScreen nickname="Mia" />);
  expect(scenery()?.protectedAreas).toBe(phoneGuards);

  jest.mocked(useSceneMeasurements).mockReturnValue(null);
  await act(() => Dimensions.set({ window: { width: 1024, height: 768, scale: 2, fontScale: 1 } }));
  expect(screen.getByTestId('home-interface')).toHaveStyle({ alignItems: 'flex-end' });
  expect(scenery()?.protectedAreas).toEqual([{ x: 0, y: 0, width: 1024, height: scenery()?.height }]);
  expect(jest.mocked(useSceneMeasurements).mock.lastCall?.[1]).toHaveLength(1);
  const tabletGuards = [{ x: 569, y: 123, width: 442, height: 600 }];
  jest.mocked(useSceneMeasurements).mockReturnValue(tabletGuards);
  await screen.rerender(<HomeScreen nickname="Mia" />);
  expect(scenery()?.protectedAreas).toBe(tabletGuards);
  expect(screen.getByRole('button', { name: 'Play game' })).toBeOnTheScreen();
});

test('frame animation shares the dialog, route, and Gentle motion gates without blocking actions', async () => {
  await render(<HomeScreen />);
  await waitFor(() => expect(jest.mocked(HomePanelFrame).mock.lastCall?.[0].motionEnabled).toBe(true));
  await fireEvent.press(screen.getByRole('button', { name: 'Exit game' }));
  expect(jest.mocked(HomePanelFrame).mock.lastCall?.[0].motionEnabled).toBe(false);
  await fireEvent.press(screen.getByRole('button', { name: 'Keep playing' }));
  expect(jest.mocked(HomePanelFrame).mock.lastCall?.[0].motionEnabled).toBe(true);
  await screen.rerender(<HomeScreen active={false} />);
  expect(jest.mocked(HomePanelFrame).mock.lastCall?.[0].motionEnabled).toBe(false);
  await screen.rerender(<HomeScreen gentleMotion={false} />);
  expect(jest.mocked(HomePanelFrame).mock.lastCall?.[0].motionEnabled).toBe(false);
  await fireEvent.press(screen.getByRole('button', { name: 'Play game' }));
  expect(screen.getByText('Your stories are coming soon.')).toBeOnTheScreen();
});

test('Home opts only Play into continuous glow and shares dialog, route and Gentle motion gates', async () => {
  const latestButton = (label: string) => jest.mocked(HomeButton).mock.calls
    .filter(call => call[0].label === label).at(-1)![0];
  const play = () => latestButton('Play game');
  await render(<HomeScreen />);
  await waitFor(() => expect(play().motionEnabled).toBe(true));
  expect(play().loopGlow).toBe(true);
  expect(latestButton('Settings').loopGlow).not.toBe(true);
  expect(latestButton('Exit game').loopGlow).not.toBe(true);
  await fireEvent.press(screen.getByRole('button', { name: 'Exit game' }));
  expect(play().motionEnabled).toBe(false);
  expect(play().loopGlow).toBe(true);
  expect(new Set(jest.mocked(HomeButton).mock.calls.filter(call => call[0].loopGlow)
    .map(call => call[0].label))).toEqual(new Set(['Play game']));
  await fireEvent.press(screen.getByRole('button', { name: 'Keep playing' }));
  expect(play().motionEnabled).toBe(true);
  await screen.rerender(<HomeScreen active={false} />);
  expect(play().motionEnabled).toBe(false);
  await screen.rerender(<HomeScreen gentleMotion={false} />);
  expect(play().motionEnabled).toBe(false);
  await fireEvent.press(screen.getByRole('button', { name: 'Play game' }));
  expect(screen.getByText('Your stories are coming soon.')).toBeOnTheScreen();
});

test('the continuous Play glow follows foreground and OS reduced-motion changes', async () => {
  const subscribeMotion = jest.spyOn(AccessibilityInfo, 'addEventListener');
  const subscribeLifecycle = jest.spyOn(AppState, 'addEventListener');
  const play = () => jest.mocked(HomeButton).mock.calls.filter(call => call[0].label === 'Play game').at(-1)![0];
  await render(<HomeScreen />);
  await waitFor(() => expect(play().motionEnabled).toBe(true));
  const motionPreference = subscribeMotion.mock.calls.find(call => call[0] === 'reduceMotionChanged')?.[1];
  const lifecycle = subscribeLifecycle.mock.calls.find(call => call[0] === 'change')?.[1];
  expect(motionPreference).toBeDefined();
  expect(lifecycle).toBeDefined();
  await act(() => lifecycle?.('background'));
  expect(play().motionEnabled).toBe(false);
  await act(() => lifecycle?.('active'));
  expect(play().motionEnabled).toBe(true);
  await act(() => motionPreference?.(true));
  expect(play().motionEnabled).toBe(false);
  await act(() => motionPreference?.(false));
  expect(play().motionEnabled).toBe(true);
});
