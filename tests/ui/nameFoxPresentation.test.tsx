import { expect, jest, test } from '@jest/globals';
import * as Skia from '@shopify/react-native-skia';
import { render } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import type { SharedValue } from 'react-native-reanimated';

import { CharacterPoseStrip } from '@/scenes/CharacterPoseStrip';
import { NameFox } from '@/scenes/NameFox';

jest.mock('@shopify/react-native-skia', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  const draw = () => jest.fn(({ children }: { children?: ReactNode }) => React.createElement(View, {}, children));
  return { Group: draw(), Image: draw(), vec: (x: number, y: number) => ({ x, y }) };
});
jest.mock('@/scenes/CharacterPoseStrip', () => ({ CharacterPoseStrip: jest.fn(() => null) }));

const clock = (value: number) => ({ value }) as SharedValue<number>;
const image = (id: string) => ({ id }) as unknown as Skia.SkImage;
const props = () => ({
  rect: { x: 0, y: 0, width: 300, height: 300 }, idle: image('idle'), closed: image('blink'),
  greetingImage: image('greeting'), curiousImage: image('curious'),
  breath: clock(1), blink: clock(0.98), greeting: clock(0), idleClock: clock(0.1),
  curiosityClock: clock(0), motionEnabled: true,
});
const eyelidGroup = () => jest.mocked(Skia.Group).mock.calls.find(([group]) => typeof group.clip === 'string')![0];
const value = (shared: unknown) => (shared as SharedValue<number>).value;

test('Name uses the caped fox eye masks and authored strip, with its paws as the motion pivot', async () => {
  const source = props();
  await render(<NameFox {...source} />);
  expect(jest.mocked(CharacterPoseStrip).mock.lastCall?.[0]).toMatchObject({
    image: source.curiousImage, phase: source.curiosityClock, enabled: true,
  });
  expect(eyelidGroup().clip).toContain(`M${(758 - 85) / 1254} ${469 / 1254}`);
  expect(eyelidGroup().clip).toContain(`M${(955 - 57) / 1254} ${402 / 1254}`);
  expect(value(eyelidGroup().opacity)).toBe(1);
  expect(jest.mocked(Skia.Group).mock.calls.some(([group]) => {
    const origin = group.origin as { x: number; y: number } | undefined;
    return origin?.x === 0.5 && origin?.y === 1171 / 1254;
  })).toBe(true);
});

test('tilted head poses never receive the stationary eyelid overlay', async () => {
  const source = props();
  source.curiosityClock.value = 0.6;
  const { rerender } = await render(<NameFox {...source} />);
  expect(value(eyelidGroup().opacity)).toBe(0);
  jest.mocked(Skia.Group).mockClear();
  source.curiosityClock.value = 0.8;
  await rerender(<NameFox {...source} />);
  expect(value(eyelidGroup().opacity)).toBe(1);
});

test('reduced motion settles the exact original pose with open eyes even when clocks keep running', async () => {
  const source = props();
  source.curiosityClock.value = 0.6;
  source.greeting.value = 1;
  await render(<NameFox {...source} motionEnabled={false} />);
  expect(jest.mocked(CharacterPoseStrip).mock.lastCall?.[0].enabled).toBe(false);
  expect(value(eyelidGroup().opacity)).toBe(0);
  const greeting = jest.mocked(Skia.Image).mock.calls.find(([entry]) => entry.image === source.greetingImage)![0];
  expect(value(greeting.opacity)).toBe(0);
});

test('the existing raised-paw greeting takes priority and missing curiosity keeps idle and blinking usable', async () => {
  const source = props();
  source.greeting.value = 1;
  await render(<NameFox {...source} curiousImage={null} />);
  expect(CharacterPoseStrip).not.toHaveBeenCalled();
  expect(jest.mocked(Skia.Image).mock.calls.some(([entry]) => entry.image === source.idle)).toBe(true);
  const greeting = jest.mocked(Skia.Image).mock.calls.find(([entry]) => entry.image === source.greetingImage)![0];
  expect(value(greeting.opacity)).toBe(1);
});
