import { expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { WelcomeMusicControl } from '@/ui/audio/WelcomeMusicControl';

test.each([
  ['playing', 'Mute music'], ['muted', 'Play music'],
  ['paused', 'Resume music'], ['error', 'Retry music'],
] as const)('%s exposes an accessible native action', async (status, name) => {
  const onPress = jest.fn();
  await render(<WelcomeMusicControl status={status} onPress={onPress} />);
  await fireEvent.press(screen.getByRole('button', { name }));
  expect(onPress).toHaveBeenCalledTimes(1);
  expect(screen.queryByText(name)).toBeNull();
  expect(screen.getByRole('button', { name })).toHaveStyle({ width: 48, height: 48 });
});

test('preparing remains an accessible cancel action while exposing the busy state', async () => {
  const onPress = jest.fn();
  await render(<WelcomeMusicControl status="loading" onPress={onPress} />);
  const control = screen.getByRole('button', { name: 'Cancel music' });
  expect(control).not.toBeDisabled();
  expect(control.props.accessibilityState).toEqual({ busy: true, selected: false });
  await fireEvent.press(control);
  expect(onPress).toHaveBeenCalledTimes(1);
});

test('the icon exposes on and off states and retains a visible keyboard focus ring', async () => {
  const onPress = jest.fn();
  await render(<WelcomeMusicControl status="playing" onPress={onPress} />);
  const playing = screen.getByRole('button', { name: 'Mute music' });
  expect(playing.props.accessibilityState.selected).toBe(true);
  await fireEvent(playing, 'focus');
  expect(playing).toHaveStyle({ borderColor: '#fff0b6' });
  await fireEvent(playing, 'blur');
  expect(playing).toHaveStyle({ borderColor: 'transparent' });
  await screen.rerender(<WelcomeMusicControl status="muted" onPress={onPress} />);
  expect(screen.getByRole('button', { name: 'Play music' }).props.accessibilityState.selected).toBe(false);
});
