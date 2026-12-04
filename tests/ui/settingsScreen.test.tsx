import { beforeEach, expect, jest, test } from '@jest/globals';
import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import { AccessibilityInfo, AppState, Dimensions, type AppStateStatus } from 'react-native';

import { settingsAssets } from '@/content/settingsAssets';
import { DEFAULT_SETTINGS } from '@/game/settings';
import { useSceneMeasurements } from '@/layout/useSceneMeasurements';
import { SettingsRoomEffects } from '@/scenes/SettingsRoomEffects';
import { WelcomeMusicControl } from '@/ui/audio/WelcomeMusicControl';
import { SettingsScreen, type SettingsScreenProps } from '@/ui/settings/SettingsScreen';

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 44, bottom: 34, left: 0, right: 0 }),
}));
jest.mock('@/scenes/SettingsRoomEffects', () => ({ SettingsRoomEffects: jest.fn(() => null) }));
jest.mock('@/layout/useSceneMeasurements', () => ({ useSceneMeasurements: jest.fn(() => null) }));

beforeEach(() => {
  AppState.currentState = 'active';
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
  jest.mocked(useSceneMeasurements).mockReturnValue([
    { x: 30, y: 120, width: 330, height: 520 }, { x: 20, y: 20, width: 100, height: 56 },
  ]);
  Dimensions.set({ window: { width: 844, height: 390, scale: 3, fontScale: 1 } });
});

test('room motion waits for its artwork and respects dialogs, reflow, route visibility and Gentle motion', async () => {
  const props: SettingsScreenProps = {
    settings: { ...DEFAULT_SETTINGS, gentleMotion: true }, status: 'ready', saving: false, error: null,
    onUpdate: jest.fn(), onRetry: jest.fn(), onRestoreDefaults: jest.fn(), onBack: jest.fn(),
    nickname: 'Mia', onSaveNickname: jest.fn(async () => true), active: true,
  };
  await render(<SettingsScreen {...props} />);
  expect(SettingsRoomEffects).not.toHaveBeenCalled();
  await fireEvent(screen.getByTestId('settings-room-image', { includeHiddenElements: true }), 'load');
  expect(jest.mocked(SettingsRoomEffects).mock.lastCall?.[0].motionEnabled).toBe(true);

  await fireEvent.press(screen.getByRole('button', { name: 'Language: English' }));
  expect(jest.mocked(SettingsRoomEffects).mock.lastCall?.[0].motionEnabled).toBe(false);
  await act(() => Dimensions.set({ window: { width: 1280, height: 900, scale: 2, fontScale: 1 } }));
  // A taller measured navigation row can change composition without replacing the open sheet.
  await fireEvent(screen.getByTestId('settings-navigation', { includeHiddenElements: true }), 'layout', {
    nativeEvent: { layout: { x: 0, y: 0, width: 1280, height: 180 } },
  });
  // Resizing retains both the landscape room and the open sheet's UI state.
  expect(screen.getByRole('header', { name: 'Language' })).toBeOnTheScreen();
  expect(screen.getByTestId('settings-control-groups', { includeHiddenElements: true })).toHaveStyle({ flexDirection: 'row' });
  await fireEvent(screen.getByTestId('settings-room-image', { includeHiddenElements: true }), 'load');
  expect(jest.mocked(SettingsRoomEffects).mock.lastCall?.[0]).toMatchObject({ motionEnabled: false, width: 1280, height: 900 });
  await fireEvent.press(screen.getByRole('button', { name: 'Done' }));
  expect(jest.mocked(SettingsRoomEffects).mock.lastCall?.[0].motionEnabled).toBe(true);

  await screen.rerender(<SettingsScreen {...props} active={false} />);
  expect(jest.mocked(SettingsRoomEffects).mock.lastCall?.[0].motionEnabled).toBe(false);
  await screen.rerender(<SettingsScreen {...props} settings={{ ...props.settings, gentleMotion: false }} />);
  expect(jest.mocked(SettingsRoomEffects).mock.lastCall?.[0].motionEnabled).toBe(false);
  expect(screen.getByRole('button', { name: 'Grown ups' })).toBeOnTheScreen();
  expect(props.onUpdate).not.toHaveBeenCalled();
});

test('Settings room suspends immediately for OS reduced motion and app backgrounding', async () => {
  let changeMotion: (value: boolean) => void = () => {};
  let changeApp: (value: AppStateStatus) => void = () => {};
  jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation((_type, callback) => {
    changeMotion = callback;
    return { remove: jest.fn() };
  });
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, callback) => {
    changeApp = callback;
    return { remove: jest.fn() };
  });
  await render(<SettingsScreen settings={{ ...DEFAULT_SETTINGS, gentleMotion: true }} status="ready" saving={false}
    error={null} onUpdate={jest.fn()} onRetry={jest.fn()} onRestoreDefaults={jest.fn()} onBack={jest.fn()}
    nickname="Mia" onSaveNickname={jest.fn(async () => true)} />);
  await fireEvent(screen.getByTestId('settings-room-image', { includeHiddenElements: true }), 'load');
  expect(jest.mocked(SettingsRoomEffects).mock.lastCall?.[0].motionEnabled).toBe(true);
  await act(() => changeMotion(true));
  expect(jest.mocked(SettingsRoomEffects).mock.lastCall?.[0].motionEnabled).toBe(false);
  await act(() => changeMotion(false));
  expect(jest.mocked(SettingsRoomEffects).mock.lastCall?.[0].motionEnabled).toBe(true);
  await act(() => changeApp('background'));
  expect(jest.mocked(SettingsRoomEffects).mock.lastCall?.[0].motionEnabled).toBe(false);
  await act(() => changeApp('active'));
  expect(jest.mocked(SettingsRoomEffects).mock.lastCall?.[0].motionEnabled).toBe(true);
});

test('Settings music shares the Back row through reflow and returns after a sheet closes', async () => {
  const toggle = jest.fn();
  const update = jest.fn();
  const back = jest.fn();
  const props: SettingsScreenProps = {
    settings: { ...DEFAULT_SETTINGS }, status: 'ready', saving: false, error: null,
    onUpdate: update, onRetry: jest.fn(), onRestoreDefaults: jest.fn(), onBack: back,
    nickname: 'Mia', onSaveNickname: jest.fn(async () => true),
    musicControl: <WelcomeMusicControl status="playing" onPress={toggle} />,
  };
  await render(<SettingsScreen {...props} />);
  const dock = screen.getByTestId('settings-music-dock');
  expect(within(screen.getByTestId('settings-composition')).getByTestId('settings-music-dock')).toBe(dock);
  const navigation = screen.getByTestId('settings-navigation');
  expect(within(navigation).getByTestId('settings-music-dock')).toBe(dock);
  expect(within(navigation).getByRole('button', { name: 'Back' })).toBeOnTheScreen();
  expect(navigation).toHaveStyle({ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingTop: 48, paddingLeft: 20, paddingRight: 20 });
  expect(screen.getByTestId('settings-card')).toHaveStyle({ height: 240, flexShrink: 0 });
  await fireEvent.press(within(dock).getByRole('button', { name: 'Mute music' }));
  expect(toggle).toHaveBeenCalledTimes(1);

  await fireEvent.press(screen.getByRole('button', { name: 'Language: English' }));
  expect(screen.getByRole('header', { name: 'Language' })).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Mute music' })).toBeNull();
  await act(() => Dimensions.set({ window: { width: 900, height: 480, scale: 2, fontScale: 2 } }));
  expect(screen.getByRole('header', { name: 'Language' })).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Mute music' })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Done' }));
  await fireEvent(screen.getByTestId('settings-navigation'), 'layout', {
    nativeEvent: { layout: { x: 0, y: 0, width: 900, height: 200 } },
  });
  expect(screen.getByTestId('settings-page')).toHaveStyle({ height: 480, overflow: 'hidden' });
  expect(screen.getByTestId('settings-card')).toHaveStyle({ height: 234 });
  await fireEvent.press(within(screen.getByTestId('settings-composition')).getByRole('button', { name: 'Mute music' }));
  expect(toggle).toHaveBeenCalledTimes(2);
  expect(update).not.toHaveBeenCalled();
  expect(back).not.toHaveBeenCalled();
});

test.each([
  [568, 320, 528, 170, true],
  [844, 390, 700, 240, true],
  [1024, 768, 700, 282, true],
  [1280, 720, 700, 282, true],
  [1376, 1024, 460, 700, false],
] as const)(
  'Settings contains its card and scenery in the %i by %i viewport', async (width, height, cardWidth, cardHeight, compact) => {
    Dimensions.set({ window: { width, height, scale: 2, fontScale: 1 } });
    await render(<SettingsScreen settings={{ ...DEFAULT_SETTINGS }} status="ready" saving={false}
      error={null} onUpdate={jest.fn()} onRetry={jest.fn()} onRestoreDefaults={jest.fn()} onBack={jest.fn()}
      nickname="Mia" onSaveNickname={jest.fn(async () => true)} />);
    expect(screen.getByTestId('settings-room-image', { includeHiddenElements: true }).props.source)
      .toBe(settingsAssets.room.source);
    await fireEvent(screen.getByTestId('settings-room-image', { includeHiddenElements: true }), 'load');
    expect(jest.mocked(SettingsRoomEffects).mock.lastCall?.[0]).toMatchObject({ width, height });
    const page = screen.getByTestId('settings-page');
    const composition = screen.getByTestId('settings-composition');
    expect(page).toHaveStyle({ height, overflow: 'hidden' });
    expect(composition).toHaveStyle({ position: 'absolute', top: 0, bottom: 0, overflow: 'hidden' });
    // The fixed composition is a direct child, with no page-level ScrollView.
    expect(composition.parent).toBe(page);
    const card = screen.getByTestId('settings-card');
    expect(card.parent).toBe(composition);
    expect(card).toHaveStyle({ alignSelf: 'flex-start', width: cardWidth, height: cardHeight, flexShrink: 0 });
    const panelScroll = within(card).getByTestId('settings-panel-scroll');
    expect(panelScroll).toHaveStyle({ flex: 1, minHeight: 0 });
    expect(within(panelScroll).getByRole('button', { name: 'Voice: Warm storyteller' })).toBeOnTheScreen();
    expect(within(panelScroll).getByTestId('slider-Volume')).toBeOnTheScreen();
    expect(within(panelScroll).getByRole('button', { name: 'Language: English' })).toBeOnTheScreen();
    expect(within(panelScroll).getByRole('switch', { name: 'Gentle motion' })).toBeOnTheScreen();
    expect(within(panelScroll).getByRole('button', { name: 'Grown ups' })).toBeOnTheScreen();
    if (compact) {
      expect(screen.getByTestId('settings-control-groups')).toHaveStyle({ flexDirection: 'row' });
      expect(within(screen.getByTestId('settings-sound-column')).getByRole('button', { name: 'Voice: Warm storyteller' })).toBeOnTheScreen();
      expect(within(screen.getByTestId('settings-sound-column')).getByTestId('slider-Volume')).toBeOnTheScreen();
      expect(within(screen.getByTestId('settings-preferences-column')).getByRole('button', { name: 'Language: English' })).toBeOnTheScreen();
      expect(within(screen.getByTestId('settings-preferences-column')).getByRole('switch', { name: 'Gentle motion' })).toBeOnTheScreen();
      expect(within(screen.getByTestId('settings-preferences-column')).getByRole('button', { name: 'Grown ups' })).toBeOnTheScreen();
    }
    expect(screen.getByRole('button', { name: 'Grown ups' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Language: English' }));
    expect(screen.getByRole('button', { name: 'Done' })).toBeOnTheScreen();
  },
);

test('the Ink settings expose the current preferences and update them directly', async () => {
  const onUpdate = jest.fn();
  const props: SettingsScreenProps = {
    inkArt: true, settings: { ...DEFAULT_SETTINGS }, status: 'ready', saving: false,
    error: null, onUpdate, onRetry: jest.fn(), onRestoreDefaults: jest.fn(), onBack: jest.fn(),
    nickname: 'Mia', onSaveNickname: jest.fn(async () => true),
  };
  const view = await render(<SettingsScreen {...props} />);
  const paper = within(screen.getByTestId('settings-card'));
  expect(paper.getAllByRole('switch').map(row => row.props.accessibilityLabel)).toEqual([
    'Sound', 'Gentle motion', 'Larger text',
  ]);
  expect(paper.queryByRole('button', { name: 'Grown ups' })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Grown ups' }));
  expect(screen.getByLabelText('Grown-up reading check')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));
  const scrollPaper = paper.getByTestId('paper-artwork-scroll',
    { includeHiddenElements: true });
  expect(scrollPaper).toBeOnTheScreen();
  expect(scrollPaper.parent).toHaveProp('pointerEvents', 'none');
  expect(scrollPaper.parent).toHaveProp('accessibilityElementsHidden', true);
  const sound = () => screen.getByRole('switch', { name: 'Sound' });
  expect(sound()).toBeChecked();
  await fireEvent.press(sound());
  expect(onUpdate).toHaveBeenLastCalledWith({ muted: true });
  await view.rerender(<SettingsScreen {...props} settings={{ ...props.settings, muted: true }} />);
  expect(sound()).not.toBeChecked();
  await fireEvent.press(screen.getByRole('switch', { name: 'Gentle motion' }));
  expect(onUpdate).toHaveBeenLastCalledWith({ gentleMotion: false });
  await fireEvent.press(screen.getByRole('switch', { name: 'Larger text' }));
  expect(onUpdate).toHaveBeenLastCalledWith({ largerText: true });
});
