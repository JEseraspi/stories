import { beforeEach, expect, jest, test } from '@jest/globals';
import * as Skia from '@shopify/react-native-skia';
import { render } from '@testing-library/react-native';
import type { ReactElement, ReactNode } from 'react';
import type { SharedValue } from 'react-native-reanimated';

import { SettingsOwl } from '@/scenes/SettingsOwl';
import { SettingsRoomEffects, type SettingsRoomEffectsProps } from '@/scenes/SettingsRoomEffects';
import { getSettingsOwlPlacement } from '@/scenes/settingsOwlMath';
import { SettingsWindowSky } from '@/scenes/SettingsWindowSky';
import * as AmbientCycle from '@/scenes/useAmbientCycle';
import { useStaticCanvasRefresh } from '@/scenes/useStaticCanvasRefresh';

// These mocks inspect readiness and composition, not GPU image rendering.
jest.mock('@shopify/react-native-skia', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  const draw = () => jest.fn(({ children }: { children?: ReactNode }) => React.createElement(View, {}, children));
  return { Canvas: draw(), Circle: draw(), Group: draw(), Image: draw(), Mask: draw(), Rect: draw(),
    RadialGradient: draw(), BlurMask: draw(), useImage: jest.fn(),
    vec: (x: number, y: number) => ({ x, y }) };
});
jest.mock('@/content/settingsOwlAssets', () => ({ settingsOwlAssets: {
  idle: 'idle', blink: 'blink', clean: 'clean', curious: 'curious',
} }));
jest.mock('@/scenes/SettingsOwl', () => ({ SettingsOwl: jest.fn(() => null) }));
jest.mock('@/scenes/SettingsWindowSky', () => ({ SettingsWindowSky: jest.fn(() => null) }));
jest.mock('@/scenes/useStaticCanvasRefresh', () => ({ useStaticCanvasRefresh: jest.fn() }));

const images = new Map<string, Skia.SkImage>();
const refresh = jest.fn();
const props: SettingsRoomEffectsProps = { width: 1672, height: 941, transform: { x: 0, y: 0, scale: 1 }, motionEnabled: false };
const image = (name: string) => ({ asset: name }) as unknown as Skia.SkImage;

beforeEach(() => {
  images.clear();
  jest.mocked(Skia.useImage).mockImplementation(source => images.get(String(source)) ?? null);
  jest.mocked(useStaticCanvasRefresh).mockReturnValue({ refresh,
    canvasRef: { current: null } as ReturnType<typeof useStaticCanvasRefresh>['canvasRef'] });
  jest.spyOn(AmbientCycle, 'useAmbientCycle').mockReturnValue({ value: 0 } as SharedValue<number>);
});

test('original-room fallback stays intact until clean plate and idle decode together, including static redraws', async () => {
  const { rerender } = await render(<SettingsRoomEffects {...props} />);
  expect(SettingsOwl).not.toHaveBeenCalled();
  expect(Skia.Mask).not.toHaveBeenCalled();
  expect(refresh).toHaveBeenCalledTimes(1);

  images.set('clean', image('clean'));
  await rerender(<SettingsRoomEffects {...props} />);
  expect(SettingsOwl).not.toHaveBeenCalled();
  expect(Skia.Mask).not.toHaveBeenCalled();
  expect(refresh).toHaveBeenCalledTimes(2);

  images.set('idle', image('idle'));
  await rerender(<SettingsRoomEffects {...props} />);
  expect(jest.mocked(SettingsOwl).mock.lastCall?.[0]).toMatchObject({
    idle: images.get('idle'), closed: null, motionEnabled: false,
  });
  expect(Skia.Mask).toHaveBeenCalledTimes(1);
  expect(refresh).toHaveBeenCalledTimes(3);

  images.set('blink', image('blink'));
  await rerender(<SettingsRoomEffects {...props} />);
  expect(jest.mocked(SettingsOwl).mock.lastCall?.[0].closed).toBe(images.get('blink'));
  expect(refresh).toHaveBeenCalledTimes(4);

  images.set('curious', image('curious'));
  await rerender(<SettingsRoomEffects {...props} />);
  expect(jest.mocked(SettingsOwl).mock.lastCall?.[0].curious).toBe(images.get('curious'));
  expect(refresh).toHaveBeenCalledTimes(5);
});

test('restoration is local, uses source dimensions, and bypasses the native-control glow guard', async () => {
  images.set('clean', image('clean'));
  images.set('idle', image('idle'));
  const owl = getSettingsOwlPlacement();
  await render(<SettingsRoomEffects {...props} width={owl.width} height={owl.height} 
    protectedAreas={[{ x: owl.feet.x - 80, y: owl.feet.y - 30, width: 150, height: 60 }]} />);
  const masks = jest.mocked(Skia.Mask).mock.calls;
  expect(masks).toHaveLength(1);
  const mask = masks[0]![0].mask as ReactElement<{ children: ReactElement; x: number; y: number; width: number; height: number }>;
  expect(mask.type).toBe(Skia.Rect);
  expect(mask.props).toEqual(expect.objectContaining(owl.patch));
  expect(mask.props.children.props).toMatchObject({ blur: 6, style: 'normal' });
  const cleanImage = jest.mocked(Skia.Image).mock.calls[0]![0];
  expect(cleanImage).toMatchObject({ image: images.get('clean'),
    x: 0, y: 0, width: owl.width, height: owl.height, fit: 'fill' });
  const source = jest.mocked(Skia.Group).mock.calls[0]![0];
  const children = source.children as readonly ReactElement<{ children: readonly ReactElement[]; invertClip?: boolean }>[];
  expect(children[0]!.props.children.some(child => child.type === SettingsOwl)).toBe(true);
  expect(children[1]!.props.invertClip).toBe(true);
  expect(children[1]!.props.children.some(child => child?.type === SettingsOwl)).toBe(false);
});

test('effective motion also requires a visible owl and decoded restoration', async () => {
  images.set('clean', image('clean'));
  images.set('idle', image('idle'));
  const { rerender } = await render(<SettingsRoomEffects {...props} motionEnabled />);
  expect(jest.mocked(SettingsOwl).mock.lastCall?.[0].motionEnabled).toBe(true);
  await rerender(<SettingsRoomEffects {...props} motionEnabled width={400} height={600} />);
  expect(jest.mocked(SettingsOwl).mock.lastCall?.[0].motionEnabled).toBe(false);
  await rerender(<SettingsRoomEffects {...props} motionEnabled protectedAreas={[
    { x: 1180, y: 490, width: 320, height: 310 },
  ]} />);
  expect(jest.mocked(SettingsOwl).mock.lastCall?.[0].motionEnabled).toBe(false);
  await rerender(<SettingsRoomEffects {...props} motionEnabled />);
  expect(jest.mocked(SettingsOwl).mock.lastCall?.[0].motionEnabled).toBe(true);
});

test('exposed sky keeps the canvas live even when the owl, lamp and fireflies are outside the crop', async () => {
  const crop = { ...props, width: 1672, height: 45, motionEnabled: true };
  const { rerender } = await render(<SettingsRoomEffects {...crop} />);
  expect(jest.mocked(SettingsWindowSky).mock.lastCall?.[0]).toMatchObject({ motionEnabled: true });
  expect(jest.mocked(SettingsWindowSky).mock.lastCall?.[0].layout.stars.length).toBeGreaterThan(0);
  expect(jest.mocked(AmbientCycle.useAmbientCycle).mock.lastCall?.[0]).toBe(false);
  expect(jest.mocked(useStaticCanvasRefresh).mock.lastCall?.[0]).toBe(true);

  await rerender(<SettingsRoomEffects {...crop} protectedAreas={[{ x: 0, y: 0, width: 1672, height: 45 }]} />);
  expect(jest.mocked(SettingsWindowSky).mock.lastCall?.[0].motionEnabled).toBe(false);
  expect(jest.mocked(useStaticCanvasRefresh).mock.lastCall?.[0]).toBe(false);

  await rerender(<SettingsRoomEffects {...crop} motionEnabled={false} />);
  expect(jest.mocked(SettingsWindowSky).mock.lastCall?.[0].layout.stars.length).toBeGreaterThan(0);
  expect(jest.mocked(SettingsWindowSky).mock.lastCall?.[0].motionEnabled).toBe(false);
  expect(jest.mocked(useStaticCanvasRefresh).mock.lastCall?.[0]).toBe(false);
});
