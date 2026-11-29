import { beforeEach, expect, jest, test } from '@jest/globals';
import * as Skia from '@shopify/react-native-skia';
import { render } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import type { SharedValue } from 'react-native-reanimated';

import { ShootingStar } from '@/scenes/HomeShootingStars';
import { motion } from '@/scenes/motion';
import { SettingsWindowSky } from '@/scenes/SettingsWindowSky';
import * as SkyMath from '@/scenes/settingsWindowSkyMath';
import * as AmbientCycle from '@/scenes/useAmbientCycle';

// Drawing props/clock ownership only; these mocks do not exercise a GPU.
jest.mock('@shopify/react-native-skia', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  const draw = () => jest.fn(({ children }: { children?: ReactNode }) => React.createElement(View, {}, children));
  return { Circle: draw(), Group: draw(), Path: draw(), RadialGradient: draw(),
    vec: (x: number, y: number) => ({ x, y }) };
});
jest.mock('@/scenes/HomeShootingStars', () => ({ ShootingStar: jest.fn(() => null) }));

const star: SkyMath.SettingsWindowSkyStar = { x: 744, y: 306, radius: 1.2, haloRadius: 7, phase: 0.17 };
const track = { start: { x: 740, y: 140 }, end: { x: 640, y: 180 },
  tailLength: 26, startsAt: 0.3, duration: 0.12 };
const layout = (stars: SkyMath.SettingsWindowSkyStar[], tracks: typeof track[]): SkyMath.SettingsWindowSkyLayout =>
  ({ stars, tracks, guards: [] });

beforeEach(() => {
  jest.spyOn(AmbientCycle, 'useAmbientCycle').mockImplementation(enabled => ({
    value: enabled ? 0.25 : 0,
  }) as SharedValue<number>);
  jest.spyOn(SkyMath, 'sampleSettingsWindowStar');
});

test.each([
  { name: 'star only', stars: [star], tracks: [], twinkling: true, shooting: false },
  { name: 'track only', stars: [], tracks: [track], twinkling: false, shooting: true },
  { name: 'empty visible sky', stars: [], tracks: [], twinkling: false, shooting: false },
])('$name starts only the needed bounded animation clock', async ({ stars, tracks, twinkling, shooting }) => {
  await render(<SettingsWindowSky layout={layout(stars, tracks)} motionEnabled />);
  expect(AmbientCycle.useAmbientCycle).toHaveBeenNthCalledWith(1, twinkling, motion.fireflies, 'loop');
  expect(AmbientCycle.useAmbientCycle).toHaveBeenNthCalledWith(2, shooting, motion.shootingStars, 'loop');
  expect(ShootingStar).toHaveBeenCalledTimes(shooting ? 1 : 0);
  if (shooting) expect(jest.mocked(ShootingStar).mock.lastCall?.[0]).toMatchObject({
    track, clock: jest.mocked(AmbientCycle.useAmbientCycle).mock.results[1]!.value,
  });
});

test('motion off keeps static glows, starts neither clock, and draws no shooting star', async () => {
  await render(<SettingsWindowSky layout={layout([star], [track])} motionEnabled={false} />);
  expect(AmbientCycle.useAmbientCycle).toHaveBeenNthCalledWith(1, false, motion.fireflies, 'loop');
  expect(AmbientCycle.useAmbientCycle).toHaveBeenNthCalledWith(2, false, motion.shootingStars, 'loop');
  expect(ShootingStar).not.toHaveBeenCalled();
  expect(SkyMath.sampleSettingsWindowStar).toHaveBeenCalledWith(0, star.phase, false);
  expect(Skia.RadialGradient).toHaveBeenCalledTimes(1);
});

test('star light stays at its exact painted source anchor and inside its authored halo', async () => {
  await render(<SettingsWindowSky layout={layout([star], [])} motionEnabled />);
  expect(SkyMath.sampleSettingsWindowStar).toHaveBeenCalledWith(0.25, star.phase, true);
  const groups = jest.mocked(Skia.Group).mock.calls.map(([props]) => props);
  expect(groups[1]!.transform).toEqual([{ translateX: star.x }, { translateY: star.y }]);
  expect(jest.mocked(Skia.RadialGradient).mock.lastCall?.[0]).toMatchObject({
    c: { x: 0, y: 0 }, r: star.haloRadius,
  });
  const circles = jest.mocked(Skia.Circle).mock.calls.map(([props]) => props);
  expect(circles).toEqual([
    expect.objectContaining({ cx: 0, cy: 0, r: star.haloRadius }),
    expect.objectContaining({ cx: 0, cy: 0, r: star.radius }),
  ]);
  expect(groups[2]!.transform).toEqual([{ scale: 1 }]);
});

test('a halo smaller than the four-pixel glint bounds its fine arms too', async () => {
  await render(<SettingsWindowSky layout={layout([{ ...star, haloRadius: 2 }], [])} motionEnabled />);
  const groups = jest.mocked(Skia.Group).mock.calls.map(([props]) => props);
  expect(groups[2]!.transform).toEqual([{ scale: 0.5 }]);
});
