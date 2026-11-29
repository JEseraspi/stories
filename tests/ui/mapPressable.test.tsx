import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Platform, Text } from 'react-native';

import { MapPressable } from '@/ui/story-map/MapPressable';

beforeEach(() => { jest.replaceProperty(Platform, 'OS', 'web'); });
afterEach(() => { jest.restoreAllMocks(); });

const focusEvent = (visible: boolean) => ({ currentTarget: { matches: jest.fn(() => visible) } });
const renderBook = async (keyboardFocusOnly = true) => {
  const onPress = jest.fn();
  await render(<MapPressable label="Coco and Fern. Story preview" selected
    keyboardFocusOnly={keyboardFocusOnly} layoutRevision="wide" onPress={onPress}>
    <Text>Coco and Fern</Text>
  </MapPressable>);
  return onPress;
};

test('pointer selection and restored focus keep book semantics and activation without the white box', async () => {
  const onPress = await renderBook();
  const button = screen.getByRole('button', { name: 'Coco and Fern. Story preview' });
  await fireEvent(button, 'focus', focusEvent(false));
  expect(button).toBeSelected();
  expect(button).toHaveStyle({ borderColor: 'transparent', outlineWidth: 0 });
  await fireEvent.press(button);
  expect(onPress).toHaveBeenCalledTimes(1);
  await fireEvent(button, 'blur');
  await fireEvent(button, 'focus', focusEvent(false));
  expect(button).toHaveStyle({ borderColor: 'transparent', outlineWidth: 0 });
});

test('keyboard focus is visible, pointer use clears it, and keyboard use restores it without a refocus', async () => {
  await renderBook();
  const button = screen.getByRole('button');
  await fireEvent(button, 'focus', focusEvent(true));
  expect(button).toHaveStyle({ borderColor: '#fff9d9', outlineStyle: 'solid', outlineWidth: 2 });
  await fireEvent(button, 'pointerDown');
  expect(button).toHaveStyle({ borderColor: 'transparent', outlineWidth: 0 });
  await fireEvent(button, 'keyDownCapture', { key: 'Enter' });
  expect(button).toHaveStyle({ borderColor: '#fff9d9', outlineStyle: 'solid', outlineWidth: 2 });
  await fireEvent(button, 'blur');
  expect(button).toHaveStyle({ borderColor: 'transparent', outlineWidth: 0 });
});

test('modifier keys and browser shortcuts do not leave a keyboard ring after pointer focus', async () => {
  await renderBook();
  const button = screen.getByRole('button');
  await fireEvent(button, 'focus', focusEvent(false));
  for (const event of [
    { key: 'Shift' }, { key: 'Control' }, { key: 'Alt' }, { key: 'Meta' },
    { key: 'l', ctrlKey: true }, { key: 'ArrowLeft', altKey: true }, { key: 'l', metaKey: true },
  ]) {
    await fireEvent(button, 'keyDownCapture', event);
    expect(button).toHaveStyle({ borderColor: 'transparent', outlineWidth: 0 });
  }
});

test('native focus retains its visible cue for accessible navigation', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const onPress = await renderBook();
  const button = screen.getByRole('button');
  await fireEvent(button, 'focus');
  expect(button).toHaveStyle({ borderColor: '#fff9d9' });
  await fireEvent.press(button);
  expect(onPress).toHaveBeenCalledTimes(1);
  await fireEvent(button, 'blur');
  expect(button).toHaveStyle({ borderColor: 'transparent' });
});

test('other map controls retain their existing focus cue without opting into keyboard-only focus', async () => {
  await renderBook(false);
  const button = screen.getByRole('button');
  await fireEvent(button, 'focus', focusEvent(false));
  expect(button).toHaveStyle({ borderColor: '#fff9d9' });
  await fireEvent(button, 'blur');
  expect(button).toHaveStyle({ borderColor: 'transparent' });
});
