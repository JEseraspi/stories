import { expect, test } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';

import { NativeCharacterPoseStrip } from '@/scenes/NativeCharacterPoseStrip';

const hidden = { includeHiddenElements: true };
const phase = { value: 0.625 } as SharedValue<number>;
const props = { source: 1, fallbackSource: 2, size: 120, phase, enabled: true, testID: 'character-clip' };

test('native frames retain one fully opaque image and reset to idle immediately with motion disabled', async () => {
  const { rerender } = await render(<NativeCharacterPoseStrip {...props} />);
  expect(screen.getByTestId('character-clip-fallback', hidden).props.source).toBe(2);
  await fireEvent(screen.getByTestId('character-clip-atlas', hidden), 'load');
  expect(screen.queryByTestId('character-clip-fallback', hidden)).toBeNull();
  const style = () => StyleSheet.flatten(screen.getByTestId('character-clip-atlas', hidden).props.style);
  expect(style()).toMatchObject({ opacity: 1, width: 480, height: 480,
    transform: [{ translateX: 0 }, { translateY: -360 }] });
  await rerender(<NativeCharacterPoseStrip {...props} enabled={false} />);
  expect(style()).toMatchObject({ opacity: 1, transform: [{ translateX: 0 }, { translateY: 0 }] });
});

test('a native atlas decode error keeps the original idle instead of a blank character', async () => {
  await render(<NativeCharacterPoseStrip {...props} />);
  await fireEvent(screen.getByTestId('character-clip-atlas', hidden), 'error');
  expect(screen.queryByTestId('character-clip-atlas', hidden)).toBeNull();
  expect(screen.getByTestId('character-clip-fallback', hidden).props.source).toBe(2);
});
