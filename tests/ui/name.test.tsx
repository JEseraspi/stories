import { beforeEach, expect, jest, test } from '@jest/globals';
import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import { AccessibilityInfo, AppState, Dimensions, Platform, TextInput } from 'react-native';

import { nameCopy } from '@/content/locales/en/name';
import { NameScene } from '@/scenes/NameScene';
import { NameScreen } from '@/ui/name/NameScreen';
import { WelcomeMusicControl } from '@/ui/audio/WelcomeMusicControl';

jest.mock('@/scenes/NameScene', () => ({ NameScene: jest.fn(() => null) }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 44, bottom: 34, left: 0, right: 0 }),
}));

beforeEach(() => {
  AppState.currentState = 'active';
  Dimensions.set({ window: { width: 844, height: 390, scale: 3, fontScale: 1 } });
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
});

test('a new or blurred draft shows friendly guidance without validation errors', async () => {
  const save = jest.fn<(nickname: string) => Promise<boolean>>().mockResolvedValue(true);
  await render(<NameScreen onSubmit={save} />);
  const field = screen.getByLabelText(nameCopy.label);
  expect(screen.getByText(nameCopy.nameHelp)).toBeOnTheScreen();
  expect(field.props.accessibilityHint).toContain(nameCopy.nameHelp);
  expect(screen.queryByRole('alert')).toBeNull();
  await fireEvent(field, 'focus');
  await fireEvent.changeText(field, '   ');
  await fireEvent(field, 'blur');
  expect(screen.getByText(nameCopy.nameHelp)).toBeOnTheScreen();
  expect(screen.queryByRole('alert')).toBeNull();
  expect(save).not.toHaveBeenCalled();
});

test.each(['button', 'keyboard'] as const)('%s submission focuses an invalid name and keeps feedback current while editing', async submitWith => {
  const save = jest.fn<(nickname: string) => Promise<boolean>>().mockResolvedValue(true);
  const focus = jest.spyOn(TextInput.prototype, 'focus');
  await render(<NameScreen onSubmit={save} />);
  const field = screen.getByLabelText(nameCopy.label);
  await fireEvent.changeText(field, '   ');
  if (submitWith === 'button') {
    await fireEvent.press(screen.getByRole('button', { name: nameCopy.start }));
  } else {
    await fireEvent(field, 'submitEditing');
  }
  expect(screen.getByRole('alert')).toHaveTextContent(nameCopy.empty);
  expect(field.props.accessibilityHint).toContain(nameCopy.empty);
  expect(field).toHaveStyle({ borderColor: '#993d2f' });
  expect(focus).toHaveBeenCalledTimes(1);
  expect(field).toHaveProp('value', '   ');
  await fireEvent.changeText(field, ' ');
  expect(screen.getByRole('alert')).toHaveTextContent(nameCopy.empty);
  await fireEvent.changeText(field, 'é'.repeat(25));
  expect(screen.getByRole('alert')).toHaveTextContent(nameCopy.tooLong);
  expect(field.props.accessibilityHint).toContain(nameCopy.tooLong);
  expect(field).toHaveProp('value', 'é'.repeat(25));
  expect(field.props.maxLength).toBeUndefined();
  expect(field.props.editable).toBe(true);
  await fireEvent.changeText(field, 'Mia\u200b');
  expect(screen.getByRole('alert')).toHaveTextContent(nameCopy.invalid);
  expect(field.props.accessibilityHint).toContain(nameCopy.invalid);
  await fireEvent.changeText(field, 'Mia');
  expect(screen.queryByRole('alert')).toBeNull();
  expect(screen.getByText(nameCopy.nameHelp)).toBeOnTheScreen();
  expect(field.props.accessibilityHint).toContain(nameCopy.nameHelp);
  expect(field).not.toHaveStyle({ borderColor: '#993d2f' });
  expect(save).not.toHaveBeenCalled();
});

test('visible characters permit composed accents and emoji, then save the trimmed name', async () => {
  const save = jest.fn<(nickname: string) => Promise<boolean>>().mockResolvedValue(true);
  await render(<NameScreen onSubmit={save} />);
  const nickname = 'e\u0301'.repeat(23) + '👨‍👩‍👧‍👦';
  await fireEvent.changeText(screen.getByLabelText('Your name or nickname'), `  ${nickname}  `);
  await fireEvent(screen.getByLabelText('Your name or nickname'), 'submitEditing');
  expect(save).toHaveBeenCalledWith(nickname);
  expect(screen.queryByRole('alert')).toBeNull();
});

test('rapid taps and keyboard submission cannot create concurrent saves', async () => {
  let finish!: (saved: boolean) => void;
  const save = jest.fn(() => new Promise<boolean>(resolve => { finish = resolve; }));
  await render(<NameScreen onSubmit={save} />);
  await fireEvent.changeText(screen.getByLabelText('Your name or nickname'), 'Mia');
  await fireEvent.press(screen.getByRole('button', { name: 'Start my story' }));
  expect(screen.getByRole('button', { name: 'Opening your story…' })).toBeDisabled();
  await fireEvent.press(screen.getByRole('button', { name: 'Opening your story…' }));
  await fireEvent(screen.getByLabelText('Your name or nickname'), 'submitEditing');
  expect(save).toHaveBeenCalledTimes(1);
  await act(() => finish(true));
});

test.each(['false', 'throw'] as const)('saving returning %s offers retry without marking the name invalid', async failure => {
  let finish!: (saved: boolean) => void;
  const save = jest.fn<(nickname: string) => Promise<boolean>>();
  if (failure === 'false') save.mockResolvedValueOnce(false);
  else save.mockRejectedValueOnce(new Error('Storage unavailable'));
  save.mockImplementationOnce(() => new Promise<boolean>(resolve => { finish = resolve; }));
  await render(<NameScreen onSubmit={save} />);
  const field = screen.getByLabelText(nameCopy.label);
  await fireEvent.changeText(field, 'María-José');
  await fireEvent.press(screen.getByRole('button', { name: nameCopy.start }));
  expect(screen.getByRole('alert')).toHaveTextContent(nameCopy.saveFailed);
  expect(field).toHaveProp('value', 'María-José');
  expect(field).not.toHaveStyle({ borderColor: '#993d2f' });
  expect(field.props.accessibilityHint).toContain(nameCopy.nameHelp);
  await fireEvent.press(screen.getByRole('button', { name: nameCopy.retry }));
  expect(save).toHaveBeenCalledTimes(2);
  expect(screen.queryByRole('alert')).toBeNull();
  expect(screen.getByRole('button', { name: nameCopy.saving })).toBeDisabled();
  expect(field).toHaveProp('value', 'María-José');
  await act(() => finish(true));
  expect(screen.queryByRole('alert')).toBeNull();
});

test('a parent save failure offers retry and hides its stale message while saving', async () => {
  let finish!: (saved: boolean) => void;
  const save = jest.fn<(nickname: string) => Promise<boolean>>()
    .mockImplementation(() => new Promise<boolean>(resolve => { finish = resolve; }));
  await render(<NameScreen onSubmit={save} saveError="Storage unavailable" />);
  const field = screen.getByLabelText(nameCopy.label);
  expect(screen.getByRole('alert')).toHaveTextContent(nameCopy.saveFailed);
  expect(field).not.toHaveStyle({ borderColor: '#993d2f' });
  await fireEvent.changeText(field, 'Mia');
  await fireEvent.press(screen.getByRole('button', { name: nameCopy.retry }));
  expect(save).toHaveBeenCalledWith('Mia');
  expect(screen.queryByRole('alert')).toBeNull();
  expect(screen.getByRole('button', { name: nameCopy.saving })).toBeDisabled();
  expect(field).toHaveProp('value', 'Mia');
  await screen.rerender(<NameScreen onSubmit={save} saveError="Storage unavailable" saving />);
  expect(screen.queryByRole('alert')).toBeNull();
  await act(() => finish(true));
  await screen.rerender(<NameScreen onSubmit={save} />);
  expect(screen.queryByRole('alert')).toBeNull();
  expect(field).toHaveProp('value', 'Mia');
});

test('web validation links the field to stable, live guidance and restores its valid state', async () => {
  jest.replaceProperty(Platform, 'OS', 'web');
  await render(<NameScreen onSubmit={jest.fn(async () => true)} />);
  const field = screen.getByLabelText(nameCopy.label);
  const descriptionId = field.props['aria-describedby'];
  expect(typeof descriptionId).toBe('string');
  expect(descriptionId.length).toBeGreaterThan(0);
  expect(screen.getByText(nameCopy.nameHelp)).toHaveProp('nativeID', descriptionId);
  expect(field).toHaveProp('aria-invalid', false);
  await fireEvent.press(screen.getByRole('button', { name: nameCopy.start }));
  expect(screen.getByRole('alert')).toHaveProp('nativeID', descriptionId);
  expect(screen.getByRole('alert')).toHaveProp('accessibilityLiveRegion', 'polite');
  expect(field).toHaveProp('aria-describedby', descriptionId);
  expect(field).toHaveProp('aria-invalid', true);
  await fireEvent.changeText(field, 'Mia');
  expect(screen.getByText(nameCopy.nameHelp)).toHaveProp('nativeID', descriptionId);
  expect(field).toHaveProp('aria-invalid', false);
});

test('iOS announces invalid keyboard submissions again while avoiding repeated guidance during editing', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => {});
  const save = jest.fn<(nickname: string) => Promise<boolean>>().mockResolvedValue(false);
  await render(<NameScreen onSubmit={save} />);
  const field = screen.getByLabelText(nameCopy.label);
  await fireEvent(field, 'focus');
  await fireEvent(field, 'blur');
  expect(announce).not.toHaveBeenCalled();
  await fireEvent(field, 'submitEditing');
  expect(announce).toHaveBeenCalledTimes(1);
  expect(announce).toHaveBeenLastCalledWith(nameCopy.empty);
  await fireEvent.changeText(field, '   ');
  expect(announce).toHaveBeenCalledTimes(1);
  await fireEvent(field, 'submitEditing');
  expect(announce).toHaveBeenCalledTimes(2);
  expect(announce).toHaveBeenLastCalledWith(nameCopy.empty);
  await fireEvent.changeText(field, 'é'.repeat(25));
  expect(announce).toHaveBeenCalledTimes(3);
  expect(announce).toHaveBeenLastCalledWith(nameCopy.tooLong);
  await fireEvent.changeText(field, 'Mia');
  expect(screen.queryByRole('alert')).toBeNull();
  expect(announce).toHaveBeenCalledTimes(3);
  await fireEvent(field, 'submitEditing');
  expect(save).toHaveBeenCalledWith('Mia');
  expect(announce).toHaveBeenCalledTimes(4);
  expect(announce).toHaveBeenLastCalledWith(nameCopy.saveFailed);
});

test('an inactive iOS screen does not announce save errors or keyboard validation', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => {});
  const save = jest.fn<(nickname: string) => Promise<boolean>>().mockResolvedValue(false);
  await render(<NameScreen onSubmit={save} active={false} saveError="Storage unavailable" />);
  await fireEvent(screen.getByLabelText(nameCopy.label), 'submitEditing');
  expect(announce).not.toHaveBeenCalled();
  expect(save).not.toHaveBeenCalled();
});

test.each(['android', 'web'] as const)('%s uses the live validation message without requesting an iOS announcement', async platform => {
  jest.replaceProperty(Platform, 'OS', platform);
  const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => {});
  await render(<NameScreen onSubmit={jest.fn(async () => true)} />);
  await fireEvent(screen.getByLabelText(nameCopy.label), 'submitEditing');
  expect(screen.getByRole('alert')).toHaveTextContent(nameCopy.empty);
  expect(screen.getByRole('alert')).toHaveProp('accessibilityLiveRegion', 'polite');
  expect(announce).not.toHaveBeenCalled();
});

test('resize, large text, and motion off preserve the draft and native action', async () => {
  const save = jest.fn<(nickname: string) => Promise<boolean>>().mockResolvedValue(true);
  await render(<NameScreen onSubmit={save} gentleMotion={false} />);
  await fireEvent.changeText(screen.getByLabelText('Your name or nickname'), "Zoë O’Neil");
  await act(() => Dimensions.set({ window: { width: 900, height: 480, scale: 2, fontScale: 2 } }));
  expect(screen.getByLabelText('Your name or nickname')).toHaveProp('value', "Zoë O’Neil");
  expect(jest.mocked(NameScene).mock.lastCall?.[0]).toMatchObject({ motionEnabled: false });
  await fireEvent.press(screen.getByRole('button', { name: 'Start my story' }));
  expect(save).toHaveBeenCalledWith("Zoë O’Neil");
});

test('a press held through reflow must be made again to submit', async () => {
  const save = jest.fn(async () => true);
  await render(<NameScreen onSubmit={save} />);
  await fireEvent.changeText(screen.getByLabelText('Your name or nickname'), 'Mia');
  await fireEvent(screen.getByRole('button', { name: 'Start my story' }), 'pressIn');
  await act(() => Dimensions.set({ window: { width: 900, height: 480, scale: 2, fontScale: 1 } }));
  await fireEvent(screen.getByRole('button', { name: 'Start my story' }), 'pressOut');
  await fireEvent.press(screen.getByRole('button', { name: 'Start my story' }));
  expect(save).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: 'Start my story' }));
  expect(save).toHaveBeenCalledTimes(1);
});

test('inactive screen rejects keyboard submission as well as button presses', async () => {
  const save = jest.fn(async () => true);
  await render(<NameScreen onSubmit={save} active={false} />);
  await fireEvent.changeText(screen.getByLabelText('Your name or nickname'), 'Mia');
  await fireEvent(screen.getByLabelText('Your name or nickname'), 'submitEditing');
  expect(screen.getByRole('button', { name: 'Start my story' })).toBeDisabled();
  expect(save).not.toHaveBeenCalled();
});

test('music scrolls inside the background and preserves the name draft through keyboard layout and reflow', async () => {
  const toggle = jest.fn();
  const save = jest.fn(async () => true);
  const music = <WelcomeMusicControl status="playing" onPress={toggle} />;
  await render(<NameScreen onSubmit={save} musicControl={music} />);
  const dock = screen.getByTestId('name-music-dock');
  expect(within(dock).getByRole('button', { name: 'Mute music' })).toBeOnTheScreen();
  expect(within(screen.getByTestId('name-composition')).getByTestId('name-music-dock')).toBe(dock);
  expect(within(screen.getByTestId('name-scroll-content')).getByRole('button', { name: 'Mute music' })).toBeOnTheScreen();
  expect(dock).toHaveStyle({ position: 'absolute', bottom: 42, right: 20 });
  await fireEvent.changeText(screen.getByLabelText('Your name or nickname'), 'Mia');
  await fireEvent(screen.getByTestId('name-layout-root'), 'layout', {
    persist: jest.fn(),
    nativeEvent: { layout: { x: 0, y: 0, width: 390, height: 360 } },
  });
  await fireEvent.press(screen.getByRole('button', { name: 'Mute music' }));
  await act(() => Dimensions.set({ window: { width: 900, height: 480, scale: 2, fontScale: 2 } }));
  expect(screen.getByLabelText('Your name or nickname')).toHaveProp('value', 'Mia');
  await fireEvent.press(within(screen.getByTestId('name-composition')).getByRole('button', { name: 'Mute music' }));
  await screen.rerender(<NameScreen onSubmit={save} musicControl={music} active={false} />);
  expect(screen.queryByRole('button', { name: 'Mute music' })).toBeNull();
  await screen.rerender(<NameScreen onSubmit={save} musicControl={music} />);
  expect(screen.getByRole('button', { name: 'Mute music' })).toBeOnTheScreen();
  expect(screen.getByLabelText('Your name or nickname')).toHaveProp('value', 'Mia');
  expect(toggle).toHaveBeenCalledTimes(2);
  expect(save).not.toHaveBeenCalled();
});
