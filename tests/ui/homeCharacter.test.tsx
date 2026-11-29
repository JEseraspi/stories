import { expect, jest, test } from '@jest/globals';
import * as Skia from '@shopify/react-native-skia';
import { render } from '@testing-library/react-native';
import { createElement, type ReactNode } from 'react';
import type { SharedValue } from 'react-native-reanimated';

import { CharacterPoseStrip } from '@/scenes/CharacterPoseStrip';
import { HomeCharacter } from '@/scenes/HomeCharacter';

jest.mock('@shopify/react-native-skia', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    Group: jest.fn(({ children }: { children?: ReactNode }) => React.createElement(View, {}, children)),
    Image: jest.fn(() => null),
    vec: (x: number, y: number) => ({ x, y }),
  };
});

jest.mock('@/scenes/CharacterPoseStrip', () => ({ CharacterPoseStrip: jest.fn(() => null) }));

const image = (asset: string) => ({ asset }) as unknown as Skia.SkImage;
const clock = (value: number) => ({ value }) as SharedValue<number>;
const defaults = () => ({
  character: 'fox' as const, rect: { x: 0, y: 0, width: 200, height: 200 },
  idle: image('idle'), closed: image('closed'), curiousImage: image('curiosity'),
  breath: clock(1), blink: clock(0.98), curiosityClock: clock(0.6), motionEnabled: true,
});

function eyelids() {
  return jest.mocked(Skia.Group).mock.calls.map(([props]) => props)
    .find(props => typeof props.clip === 'string')!.opacity;
}

test('moving head poses suppress fixed eye overlays while the resting head can blink', async () => {
  const props = defaults();
  const { rerender } = await render(createElement(HomeCharacter, props));
  expect(eyelids()).toMatchObject({ value: 0 });
  jest.mocked(Skia.Group).mockClear();
  await rerender(createElement(HomeCharacter, { ...props, curiosityClock: clock(0.2) }));
  expect(eyelids()).toMatchObject({ value: 1 });
});

test('the greeting blends over a continuous curiosity pose without snapping the head to idle', async () => {
  await render(createElement(HomeCharacter, { ...defaults(), greeting: clock(0.7), greetingImage: image('greeting') }));
  const strip = jest.mocked(CharacterPoseStrip).mock.calls.at(-1)![0];
  expect(strip.phase.value).toBe(0.6);
  const groups = jest.mocked(Skia.Group).mock.calls.map(([props]) => props);
  expect(groups.find(props => props.origin)?.origin).toEqual({ x: 0.5, y: 0.92 });
  const idle = groups.find(props => props.opacity && !props.clip)?.opacity as SharedValue<number>;
  expect(idle.value).toBeCloseTo(0.3);
});

test('disabling motion immediately restores open eyes, grounded idle scale and no greeting despite stale clocks', async () => {
  await render(createElement(HomeCharacter, { ...defaults(), motionEnabled: false,
    greeting: clock(1), greetingImage: image('greeting') }));
  const strip = jest.mocked(CharacterPoseStrip).mock.calls.at(-1)![0];
  expect(strip.phase.value).toBe(0);
  expect(strip.enabled).toBe(false);
  expect(eyelids()).toMatchObject({ value: 0 });
  const body = jest.mocked(Skia.Group).mock.calls.map(([props]) => props).find(props => props.origin)!;
  expect(body.transform).toMatchObject({ value: [{ scaleY: 1 }] });
  expect(jest.mocked(Skia.Image).mock.calls.at(-1)![0].opacity).toMatchObject({ value: 0 });
});

test('missing curiosity media retains the original character and blink without drawing an unavailable strip', async () => {
  const props = defaults();
  await render(createElement(HomeCharacter, { ...props, curiousImage: null }));
  expect(CharacterPoseStrip).not.toHaveBeenCalled();
  expect(jest.mocked(Skia.Image).mock.calls[0]![0].image).toBe(props.idle);
  expect(eyelids()).toMatchObject({ value: 1 });
});

test('the owl staggers its curious head turn and keeps paws steady without a whole-body rotation', async () => {
  await render(createElement(HomeCharacter, { ...defaults(), character: 'owl', curiosityClock: clock(0.1) }));
  expect(jest.mocked(CharacterPoseStrip).mock.calls.at(-1)![0].phase.value).toBeCloseTo(0.6);
  const body = jest.mocked(Skia.Group).mock.calls.map(([props]) => props).find(props => props.origin)!;
  expect(body.transform).toMatchObject({ value: [{ scaleY: 1.012 }] });
});
