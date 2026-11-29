import { expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import * as Reanimated from 'react-native-reanimated';

import { buttonMotion } from '@/ui/home/buttonMotion';
import { HomeButton } from '@/ui/home/HomeButton';

// Keep native shared-value identity while using the installed animation mock.
jest.mock('react-native-reanimated', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const adapter = jest.requireActual<typeof Reanimated>('react-native-reanimated/mock');
  return {
    ...adapter,
    useAnimatedStyle: jest.fn(adapter.useAnimatedStyle),
    useSharedValue: (initial: number) => {
      const stable = React.useRef<Reanimated.SharedValue<number> | null>(null);
      if (stable.current === null) stable.current = adapter.useSharedValue(initial);
      return stable.current;
    },
  };
});

// The installed mock snapshots styles before effects update shared values. Run
// the latest worklet to check its settled value, as the native UI thread does.
const currentGlowStyle = () => jest.mocked(Reanimated.useAnimatedStyle).mock.calls.at(-1)![0]();

const renderButton = async (options: Partial<Parameters<typeof HomeButton>[0]> = {}) => {
  const onPress = jest.fn();
  await render(<HomeButton label="Start my story" icon="play" motionEnabled onPress={onPress} {...options} />);
  return onPress;
};
const measureVisual = async () => {
  const glow = screen.getByTestId('home-button-glow', { includeHiddenElements: true });
  await fireEvent(glow.parent!, 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 342, height: 64 } } });
};

test.each(['gold', 'violet', 'teal'] as const)('only active %s buttons emit light and animate the bloom', async tone => {
  const repeat = jest.spyOn(Reanimated, 'withRepeat');
  await renderButton({ tone });
  await measureVisual();
  const glow = screen.getByTestId('home-button-glow', { includeHiddenElements: true });
  expect(currentGlowStyle()).toEqual({ opacity: 0 });
  expect(StyleSheet.flatten(glow.props.style).borderWidth).toBeUndefined();
  expect(repeat).not.toHaveBeenCalled();
  expect(screen.queryAllByTestId('mock-skia-circle', { includeHiddenElements: true })).toHaveLength(0);
  await fireEvent(screen.getByRole('button'), 'hoverIn', { nativeEvent: { pointerType: 'mouse' } });
  expect(currentGlowStyle()).toEqual({ opacity: 1 });
  expect(repeat).toHaveBeenCalledTimes(1);
  expect(screen.queryAllByTestId('mock-skia-circle', { includeHiddenElements: true })).toHaveLength(20);
  repeat.mockClear();
  await fireEvent(screen.getByRole('button'), 'hoverOut');
  expect(currentGlowStyle()).toEqual({ opacity: 0 });
  expect(screen.queryAllByTestId('mock-skia-circle', { includeHiddenElements: true })).toHaveLength(0);
  expect(repeat).not.toHaveBeenCalled();
});

test.each([['focus', 'blur'], ['hoverIn', 'hoverOut']] as const)(
  '%s fades in the glow without changing geometry and %s clears it', async (enter, leave) => {
    const timing = jest.spyOn(Reanimated, 'withTiming');
    const animated = jest.spyOn(Reanimated, 'useAnimatedStyle');
    await renderButton();
    await measureVisual();
    await fireEvent(screen.getByRole('button'), enter, { nativeEvent: { pointerType: 'mouse' } });
    expect(animated.mock.calls.at(-1)![0]()).toEqual({ opacity: 1 });
    expect(timing).toHaveBeenCalledWith(1, expect.objectContaining({ duration: buttonMotion.attentionIn }));
    if (enter === 'hoverIn') expect(screen.getByRole('button')).toHaveStyle({ borderColor: 'transparent' });
    await fireEvent(screen.getByRole('button'), leave);
    expect(animated.mock.calls.at(-1)![0]()).toEqual({ opacity: 0 });
    expect(timing).toHaveBeenCalledWith(0, expect.objectContaining({ duration: buttonMotion.attentionOut }));
    expect(timing.mock.calls.every(call => call[2] === undefined)).toBe(true);
  },
);

test('touch does not activate hover and pointer exit retains keyboard focus feedback', async () => {
  await renderButton();
  await fireEvent(screen.getByRole('button'), 'hoverIn', { nativeEvent: { pointerType: 'touch' } });
  expect(currentGlowStyle()).toEqual({ opacity: 0 });
  await fireEvent(screen.getByRole('button'), 'focus');
  await fireEvent(screen.getByRole('button'), 'hoverIn', { nativeEvent: { pointerType: 'mouse' } });
  await fireEvent(screen.getByRole('button'), 'hoverOut');
  expect(currentGlowStyle()).toEqual({ opacity: 1 });
  expect(screen.getByRole('button')).toHaveStyle({ borderColor: '#fff9de' });
  await fireEvent(screen.getByRole('button'), 'blur');
  expect(currentGlowStyle()).toEqual({ opacity: 0 });
});

test('press/release keep the visual and activation target fixed and invoke the action immediately', async () => {
  const timing = jest.spyOn(Reanimated, 'withTiming');
  const onPress = await renderButton();
  await fireEvent(screen.getByRole('button'), 'focus');
  const initial = StyleSheet.flatten(screen.getByRole('button').props.style);
  timing.mockClear();
  await fireEvent(screen.getByRole('button'), 'pressIn');
  expect(onPress).not.toHaveBeenCalled();
  expect(StyleSheet.flatten(screen.getByRole('button').props.style)).toEqual(initial);
  await fireEvent(screen.getByRole('button'), 'pressOut');
  await fireEvent.press(screen.getByRole('button'));
  expect(onPress).toHaveBeenCalledTimes(1);
  expect(timing).not.toHaveBeenCalled();
  expect(StyleSheet.flatten(screen.getByRole('button').props.style).transform).toBeUndefined();
});

test.each(['focus', 'hoverIn'] as const)('%s glow survives reflow without moving the control', async event => {
  await renderButton({ layoutRevision: 'compact' });
  await fireEvent(screen.getByRole('button'), event, { nativeEvent: { pointerType: 'mouse' } });
  await fireEvent(screen.getByRole('button'), 'layout', {
    nativeEvent: { layout: { x: 0, y: 24, width: 340, height: 68 } },
  });
  await screen.rerender(<HomeButton label="Start my story" icon="play" motionEnabled layoutRevision="wide" onPress={jest.fn()} />);
  expect(currentGlowStyle()).toEqual({ opacity: 1 });
  expect(StyleSheet.flatten(screen.getByRole('button').props.style).transform).toBeUndefined();
});

test.each(['measurement', 'layoutRevision'] as const)('a press moved by %s needs a fresh activation', async change => {
  const onPress = await renderButton({ layoutRevision: 'compact' });
  await fireEvent(screen.getByRole('button'), 'pressIn');
  if (change === 'measurement') {
    await fireEvent(screen.getByRole('button'), 'layout', {
      nativeEvent: { layout: { x: 0, y: 24, width: 340, height: 68 } },
    });
  } else {
    await screen.rerender(<HomeButton label="Start my story" icon="play" motionEnabled layoutRevision="wide" onPress={onPress} />);
  }
  await fireEvent(screen.getByRole('button'), 'pressOut');
  await fireEvent.press(screen.getByRole('button'));
  expect(onPress).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button'));
  expect(onPress).toHaveBeenCalledTimes(1);
});

test.each(['busy', 'disabled'] as const)('%s hides the glow and preserves stale-press cancellation through reflow', async state => {
  const onPress = await renderButton();
  await fireEvent(screen.getByRole('button'), 'focus');
  await fireEvent(screen.getByRole('button'), 'pressIn');
  await screen.rerender(<HomeButton label="Start my story" icon="play" motionEnabled onPress={onPress}
    busy={state === 'busy'} disabled={state === 'disabled'} />);
  expect(screen.getByRole('button')).toBeDisabled();
  expect(screen.getByTestId('home-button-glow', { includeHiddenElements: true })).toHaveStyle({ opacity: 0 });
  await fireEvent.press(screen.getByRole('button'));
  expect(onPress).not.toHaveBeenCalled();
  await screen.rerender(<HomeButton label="Start my story" icon="play" motionEnabled onPress={onPress} />);
  await fireEvent(screen.getByRole('button'), 'layout', {
    nativeEvent: { layout: { x: 0, y: 24, width: 340, height: 68 } },
  });
  await fireEvent(screen.getByRole('button'), 'pressOut');
  await fireEvent.press(screen.getByRole('button'));
  expect(onPress).not.toHaveBeenCalled();
  await fireEvent(screen.getByRole('button'), 'pressIn');
  await fireEvent(screen.getByRole('button'), 'pressOut');
  await fireEvent.press(screen.getByRole('button'));
  expect(onPress).toHaveBeenCalledTimes(1);
});

test.each(['gold', 'violet', 'teal'] as const)('reduced motion keeps %s feedback immediate, stationary and playable', async tone => {
  const timing = jest.spyOn(Reanimated, 'withTiming');
  const repeat = jest.spyOn(Reanimated, 'withRepeat');
  const onPress = await renderButton({ tone, motionEnabled: false });
  await measureVisual();
  await fireEvent(screen.getByRole('button'), 'hoverIn', { nativeEvent: { pointerType: 'mouse' } });
  expect(screen.getByTestId('home-button-glow', { includeHiddenElements: true })).toHaveStyle({ opacity: 1 });
  expect(screen.queryAllByTestId('mock-skia-circle', { includeHiddenElements: true })).toHaveLength(0);
  await fireEvent(screen.getByRole('button'), 'hoverOut');
  expect(screen.getByTestId('home-button-glow', { includeHiddenElements: true })).toHaveStyle({ opacity: 0 });
  await fireEvent.press(screen.getByRole('button'));
  expect(onPress).toHaveBeenCalledTimes(1);
  expect(timing).not.toHaveBeenCalled();
  expect(repeat).not.toHaveBeenCalled();
});

test('reduced motion during a held press and unmount cancel effects without blocking activation', async () => {
  const cancel = jest.spyOn(Reanimated, 'cancelAnimation');
  const timing = jest.spyOn(Reanimated, 'withTiming');
  const onPress = await renderButton();
  await fireEvent(screen.getByRole('button'), 'focus');
  await measureVisual();
  expect(screen.queryAllByTestId('mock-skia-circle', { includeHiddenElements: true })).toHaveLength(20);
  await fireEvent(screen.getByRole('button'), 'pressIn');
  cancel.mockClear();
  await screen.rerender(<HomeButton label="Start my story" icon="play" motionEnabled={false} onPress={onPress} />);
  expect(cancel).toHaveBeenCalled();
  expect(screen.queryAllByTestId('mock-skia-circle', { includeHiddenElements: true })).toHaveLength(0);
  timing.mockClear();
  await fireEvent(screen.getByRole('button'), 'pressOut');
  await fireEvent.press(screen.getByRole('button'));
  expect(onPress).toHaveBeenCalledTimes(1);
  expect(timing).not.toHaveBeenCalled();
  cancel.mockClear();
  await screen.unmount();
  expect(cancel).toHaveBeenCalled();
});

test('next icon follows the centered action label while the accessible name stays unchanged', async () => {
  await renderButton({ icon: 'next' });
  const label = screen.getByText('Start my story');
  const chevron = screen.getByText('\u203a');
  expect(label.parent).toBe(chevron.parent);
  expect(label.parent!.children).toEqual([label, chevron]);
  // The label keeps its content width at normal text size, while retaining
  // native wrapping/scaling when accessibility text cannot fit the row.
  expect(StyleSheet.flatten(label.props.style)).toEqual(expect.objectContaining({
    flexBasis: 'auto', flexGrow: 0, flexShrink: 1,
  }));
  expect(label.props.numberOfLines).toBeUndefined();
  expect(label.props.allowFontScaling).not.toBe(false);
  expect(screen.getByRole('button', { name: 'Start my story' })).toBeEnabled();
});

test('disabling a hovered button stops its particle clock and removes emitted light', async () => {
  const cancel = jest.spyOn(Reanimated, 'cancelAnimation');
  await renderButton();
  await measureVisual();
  await fireEvent(screen.getByRole('button'), 'hoverIn', { nativeEvent: { pointerType: 'mouse' } });
  expect(screen.queryAllByTestId('mock-skia-circle', { includeHiddenElements: true })).toHaveLength(20);
  cancel.mockClear();
  await screen.rerender(<HomeButton label="Start my story" icon="play" motionEnabled disabled onPress={jest.fn()} />);
  expect(cancel).toHaveBeenCalled();
  expect(currentGlowStyle()).toEqual({ opacity: 0 });
  expect(screen.queryAllByTestId('mock-skia-circle', { includeHiddenElements: true })).toHaveLength(0);
});

test('the continuous glow opt-in emits light before hover and survives pointer and focus exit', async () => {
  const repeat = jest.spyOn(Reanimated, 'withRepeat');
  const onPress = await renderButton({ loopGlow: true });
  await measureVisual();
  expect(currentGlowStyle()).toEqual({ opacity: 1 });
  expect(repeat).toHaveBeenCalledTimes(1);
  expect(screen.queryAllByTestId('mock-skia-circle', { includeHiddenElements: true })).toHaveLength(20);
  repeat.mockClear();
  await fireEvent(screen.getByRole('button'), 'focus');
  await fireEvent(screen.getByRole('button'), 'hoverIn', { nativeEvent: { pointerType: 'mouse' } });
  await fireEvent(screen.getByRole('button'), 'hoverOut');
  await fireEvent(screen.getByRole('button'), 'blur');
  expect(currentGlowStyle()).toEqual({ opacity: 1 });
  expect(screen.queryAllByTestId('mock-skia-circle', { includeHiddenElements: true })).toHaveLength(20);
  expect(repeat).not.toHaveBeenCalled();
  expect(StyleSheet.flatten(screen.getByRole('button').props.style).transform).toBeUndefined();
  await fireEvent.press(screen.getByRole('button'));
  expect(onPress).toHaveBeenCalledTimes(1);
});

test('continuous glow is static and immediately playable with reduced motion', async () => {
  const repeat = jest.spyOn(Reanimated, 'withRepeat');
  const timing = jest.spyOn(Reanimated, 'withTiming');
  const onPress = await renderButton({ loopGlow: true, motionEnabled: false });
  await measureVisual();
  expect(currentGlowStyle()).toEqual({ opacity: 1 });
  expect(screen.queryAllByTestId('mock-skia-circle', { includeHiddenElements: true })).toHaveLength(0);
  await fireEvent(screen.getByRole('button'), 'hoverOut');
  await fireEvent(screen.getByRole('button'), 'blur');
  expect(currentGlowStyle()).toEqual({ opacity: 1 });
  expect(repeat).not.toHaveBeenCalled();
  expect(timing).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button'));
  expect(onPress).toHaveBeenCalledTimes(1);
});

test.each(['busy', 'disabled'] as const)('%s suspends a continuous glow until the button is available', async state => {
  const repeat = jest.spyOn(Reanimated, 'withRepeat');
  const cancel = jest.spyOn(Reanimated, 'cancelAnimation');
  const onPress = await renderButton({ loopGlow: true });
  await measureVisual();
  expect(screen.queryAllByTestId('mock-skia-circle', { includeHiddenElements: true })).toHaveLength(20);
  repeat.mockClear();
  cancel.mockClear();
  await screen.rerender(<HomeButton label="Play game" icon="play" motionEnabled loopGlow
    busy={state === 'busy'} disabled={state === 'disabled'} onPress={onPress} />);
  expect(screen.getByRole('button')).toBeDisabled();
  expect(currentGlowStyle()).toEqual({ opacity: 0 });
  expect(screen.queryAllByTestId('mock-skia-circle', { includeHiddenElements: true })).toHaveLength(0);
  expect(cancel).toHaveBeenCalled();
  expect(repeat).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button'));
  expect(onPress).not.toHaveBeenCalled();
  await screen.rerender(<HomeButton label="Play game" icon="play" motionEnabled loopGlow onPress={onPress} />);
  expect(currentGlowStyle()).toEqual({ opacity: 1 });
  expect(screen.queryAllByTestId('mock-skia-circle', { includeHiddenElements: true })).toHaveLength(20);
  expect(repeat).toHaveBeenCalledTimes(1);
});

test('turning continuous glow off returns the button to hover-only behavior', async () => {
  const cancel = jest.spyOn(Reanimated, 'cancelAnimation');
  const onPress = await renderButton({ loopGlow: true });
  await measureVisual();
  cancel.mockClear();
  await screen.rerender(<HomeButton label="Play game" icon="play" motionEnabled onPress={onPress} />);
  expect(currentGlowStyle()).toEqual({ opacity: 0 });
  expect(screen.queryAllByTestId('mock-skia-circle', { includeHiddenElements: true })).toHaveLength(0);
  expect(cancel).toHaveBeenCalled();
  await fireEvent(screen.getByRole('button'), 'hoverIn', { nativeEvent: { pointerType: 'mouse' } });
  expect(currentGlowStyle()).toEqual({ opacity: 1 });
  expect(screen.queryAllByTestId('mock-skia-circle', { includeHiddenElements: true })).toHaveLength(20);
});
