import { beforeEach, expect, jest, test } from '@jest/globals';
import * as Skia from '@shopify/react-native-skia';
import { fireEvent, render, screen, within } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';

import { bibiBellaAssets } from '@/content/bibiBellaAssets';
import { getBibiBellaComposition } from '@/layout/bibiBellaComposition';
import { BibiBellaAtmosphere } from '@/scenes/BibiBellaAtmosphere';
import { BibiBellaScene } from '@/scenes/BibiBellaScene';
import { BibiBellaSceneFallback } from '@/scenes/BibiBellaSceneFallback';
import { bibiBellaLighting, gardenCamera } from '@/scenes/bibiBellaEnvironment';
import { useBibiBellaMotion } from '@/scenes/useBibiBellaMotion';

// Exercise render wiring and selected frames; drawing boundaries do not verify GPU output.
jest.mock('@shopify/react-native-skia', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  const draw = () => jest.fn(({ children }: { children?: ReactNode }) => React.createElement(View, {}, children));
  return { Image: draw(), Circle: draw(), Group: draw(), Oval: draw(), Path: draw(), Rect: draw(),
    RadialGradient: draw(), useImage: jest.fn((source: number) => ({ source })),
    vec: (x: number, y: number) => ({ x, y }) };
});
jest.mock('@/scenes/SceneCanvas', () => ({ SceneCanvas: ({ children }: { children?: ReactNode }) => children }));
jest.mock('@/scenes/useStaticCanvasRefresh', () => ({
  useStaticCanvasRefresh: () => ({ canvasRef: { current: null }, refresh: () => undefined }),
}));
jest.mock('@/scenes/useBibiBellaMotion', () => ({ useBibiBellaMotion: jest.fn() }));
jest.mock('@/content/bibiBellaAssets', () => ({ bibiBellaAssets: {
  'bibi-bella.garden': 100, 'bibi-bella.bibi.idle': 101, 'bibi-bella.bibi.poses': 102,
  'bibi-bella.bella.idle': 103, 'bibi-bella.bella.poses': 104, 'bibi-bella.leaf-cup': 105,
} }));

const hidden = { includeHiddenElements: true };
const shared = (value: number) => ({ value }) as SharedValue<number>;
const motion = { motionEnabled: true, clock: shared(0), breath: shared(0), drift: shared(0),
  reaction: shared(1), entrance: shared(1) };
const props = { sceneId: 'daisy-garden', phase: 'awaiting_input', active: true, gentleMotion: true, width: 800, height: 400 };
const style = (id: string) => StyleSheet.flatten(screen.getByTestId(id, hidden).props.style);
const sourceImages = (source: number) => screen.container.queryAll(image => image.props.source === source);
const sourceImage = (source: number) => sourceImages(source)[0]!;
const atlas = (friend: 'bibi' | 'bella') => sourceImage(bibiBellaAssets[`bibi-bella.${friend}.poses`]);
const atlasStyle = (friend: 'bibi' | 'bella') => StyleSheet.flatten(atlas(friend).props.style);

beforeEach(() => {
  motion.motionEnabled = true;
  for (const key of ['clock', 'breath', 'drift'] as const) motion[key].value = 0;
  motion.reaction.value = 1;
  motion.entrance.value = 1;
  jest.mocked(useBibiBellaMotion).mockReturnValue(motion);
});

test('fallback keeps the painted still until the atlas loads and restores it on decode failure', async () => {
  await render(<BibiBellaSceneFallback {...props} />);
  expect(sourceImage(bibiBellaAssets['bibi-bella.bibi.idle'])).toBeDefined();
  expect(atlasStyle('bibi').opacity).toBe(0);
  await fireEvent(atlas('bibi'), 'load');
  expect(atlasStyle('bibi').opacity).toBe(1);
  expect(sourceImages(bibiBellaAssets['bibi-bella.bibi.idle'])).toHaveLength(0);
  await fireEvent(atlas('bibi'), 'error');
  expect(sourceImage(bibiBellaAssets['bibi-bella.bibi.idle'])).toBeDefined();
  expect(sourceImages(bibiBellaAssets['bibi-bella.bibi.poses'])).toHaveLength(0);
  expect(atlas('bella')).toBeDefined();
});

test('loaded fallback character and scenery advance visual state without remounting frames', async () => {
  await render(<BibiBellaSceneFallback {...props} />);
  await fireEvent(atlas('bella'), 'load');
  const restingBody = style('story-bella').transform;
  const restingFrame = atlasStyle('bella').transform;
  const restingGarden = style('story-garden-motion').transform;
  motion.clock.value = 0.36;
  motion.breath.value = 0.25;
  motion.drift.value = 0.25;
  await screen.rerender(<BibiBellaSceneFallback {...props} />);
  expect(style('story-bella').transform).not.toEqual(restingBody);
  expect(style('story-garden-motion').transform).not.toEqual(restingGarden);
  expect(atlasStyle('bella').opacity).toBe(1);
  expect(atlasStyle('bella').transform).not.toEqual(restingFrame);
  motion.clock.value = 0.2;
  await screen.rerender(<BibiBellaSceneFallback {...props} />);
  expect(atlasStyle('bella').transform).toEqual(restingFrame);
  expect(atlasStyle('bella').opacity).toBe(1);
});

test('committed dewdrop branches visibly preserve their different outcomes across reflow', async () => {
  const scene = { ...props, sceneId: 'dewdrop', phase: 'feedback' };
  await render(<BibiBellaSceneFallback {...scene} />);
  const fullDrop = style('story-dewdrop');
  await fireEvent(atlas('bibi'), 'load');
  await screen.rerender(<BibiBellaSceneFallback {...scene} selectedChoiceId="share-dewdrop" />);
  expect(style('story-dewdrop').transform).not.toEqual(fullDrop.transform);
  expect(style('story-dewdrop').opacity).toBeLessThan(fullDrop.opacity);
  await screen.rerender(<BibiBellaSceneFallback {...scene} selectedChoiceId="leaf-cup" />);
  expect(screen.queryByTestId('story-dewdrop', hidden)).toBeNull();
  expect(style('story-leaf-cup').opacity).toBe(1);
  await screen.rerender(<BibiBellaSceneFallback {...scene} width={420} height={240} selectedChoiceId="leaf-cup" />);
  expect(style('story-leaf-cup').opacity).toBe(1);
  expect(atlasStyle('bibi').opacity).toBe(1);
});

test('goodnight kiss is visible during its reaction and remains a static outcome with motion disabled', async () => {
  const scene = { ...props, sceneId: 'goodnight-promise', phase: 'feedback', selectedChoiceId: 'blow-kiss' };
  motion.reaction.value = 0.4;
  await render(<BibiBellaSceneFallback {...scene} />);
  expect(style('story-goodnight-kiss').opacity).toBeGreaterThan(0);
  const reacting = atlasStyle('bibi').transform;
  motion.motionEnabled = false;
  await screen.rerender(<BibiBellaSceneFallback {...scene} gentleMotion={false} />);
  const stillBody = style('story-bibi').transform;
  const stillKiss = style('story-goodnight-kiss');
  expect(stillKiss.opacity).toBeGreaterThan(0);
  expect(atlasStyle('bibi').transform).not.toEqual(reacting);
  for (const value of [0, 0.5, 1]) {
    motion.clock.value = value;
    motion.breath.value = value;
    motion.drift.value = value;
    motion.reaction.value = value;
    await screen.rerender(<BibiBellaSceneFallback {...scene} gentleMotion={false} />);
    expect(style('story-bibi').transform).toEqual(stillBody);
    expect(style('story-goodnight-kiss')).toEqual(stillKiss);
    expect(style('story-garden-motion').transform).toEqual([{ translateX: 0 }, { translateY: 0 }]);
  }
});

test.each(['daisy-garden', 'dewdrop', 'evening-path', 'goodnight-promise'])(
  '%s maps native and fallback effects to the same painted crop, camera and lighting', async sceneId => {
    motion.drift.value = 0.25;
    const scene = { ...props, sceneId };
    const composition = getBibiBellaComposition(props.width, props.height, sceneId);
    const camera = gardenCamera(motion.drift.value, true, props.width, props.height);
    const fallback = await render(<BibiBellaSceneFallback {...scene} />);
    const fallbackCrop = style('story-garden-motion');
    expect(fallbackCrop).toMatchObject({ left: composition.plate.x, top: composition.plate.y,
      width: composition.plate.width, height: composition.plate.height,
      transform: [{ translateX: camera.x }, { translateY: camera.y }] });
    expect(screen.container.queryAll(svg => svg.props.vbWidth === 1672 && svg.props.vbHeight === 940
      && svg.props.bbWidth === composition.plate.width && svg.props.bbHeight === composition.plate.height)).toHaveLength(1);
    expect(screen.container.queryAll(view =>
      StyleSheet.flatten(view.props.style)?.backgroundColor === bibiBellaLighting(sceneId))).toHaveLength(1);
    await fallback.unmount();
    await render(<BibiBellaScene {...scene} />);
    const images = jest.mocked(Skia.Image).mock.calls.map(([drawing]) => drawing);
    expect(images.find(drawing => (drawing.image as unknown as { source: number }).source === bibiBellaAssets['bibi-bella.garden']))
      .toMatchObject({ x: fallbackCrop.left, y: fallbackCrop.top, width: fallbackCrop.width, height: fallbackCrop.height });
    const groups = jest.mocked(Skia.Group).mock.calls.map(([drawing]) => drawing);
    expect(groups.some(drawing => JSON.stringify((drawing.transform as SharedValue<unknown>)?.value)
      === JSON.stringify(fallbackCrop.transform))).toBe(true);
    expect(groups.some(drawing => JSON.stringify(drawing.transform) === JSON.stringify([
      { translateX: composition.plate.x }, { translateY: composition.plate.y }, { scale: composition.plate.width / 1672 },
    ]))).toBe(true);
    expect(jest.mocked(Skia.Rect).mock.lastCall?.[0].color).toBe(bibiBellaLighting(sceneId));
  },
);

test('narration dims and restores only the ambient overlays in both renderers', async () => {
  const scene = { ...props, sceneId: 'dewdrop', phase: 'feedback', selectedChoiceId: 'leaf-cup' };
  const fallback = await render(<BibiBellaSceneFallback {...scene} narrating />);
  await fireEvent(atlas('bibi'), 'load');
  await fireEvent(atlas('bella'), 'load');
  expect(style('story-garden-atmosphere').opacity).toBe(0.55);
  const atmosphere = screen.getByTestId('story-garden-atmosphere', hidden);
  expect(within(atmosphere).queryByTestId('story-bibi', hidden)).toBeNull();
  expect(within(atmosphere).queryByTestId('story-bella', hidden)).toBeNull();
  expect(within(atmosphere).queryByTestId('story-leaf-cup', hidden)).toBeNull();
  const friends = [atlasStyle('bibi'), atlasStyle('bella')];
  const cup = style('story-leaf-cup');
  expect(friends.map(friend => friend.opacity)).toEqual([1, 1]);
  expect(cup.opacity).toBe(1);
  await fallback.rerender(<BibiBellaSceneFallback {...scene} narrating={false} />);
  expect(style('story-garden-atmosphere').opacity).toBe(1);
  expect([atlasStyle('bibi'), atlasStyle('bella')]).toEqual(friends);
  expect(style('story-leaf-cup')).toEqual(cup);
  await fallback.unmount();

  const native = await render(<BibiBellaScene {...scene} narrating />);
  const dimmed = jest.mocked(Skia.Group).mock.calls.map(([drawing]) => drawing)
    .filter(drawing => drawing.opacity === 0.55);
  expect(dimmed).toHaveLength(1);
  // The dimmed group's sole child is atmosphere; character and prop groups are siblings.
  expect(dimmed[0]!.children).toMatchObject({ type: BibiBellaAtmosphere });
  const sources = () => jest.mocked(Skia.Image).mock.calls.map(([drawing]) =>
    (drawing.image as unknown as { source: number }).source);
  expect(sources()).toEqual(expect.arrayContaining([bibiBellaAssets['bibi-bella.bibi.poses'],
    bibiBellaAssets['bibi-bella.bella.poses'], bibiBellaAssets['bibi-bella.leaf-cup']]));
  jest.mocked(Skia.Group).mockClear();
  jest.mocked(Skia.Image).mockClear();
  await native.rerender(<BibiBellaScene {...scene} narrating={false} />);
  const restored = jest.mocked(Skia.Group).mock.calls.map(([drawing]) => drawing);
  expect(restored.some(drawing => drawing.opacity === 0.55)).toBe(false);
  expect(restored.find(drawing => drawing.opacity === 1)?.children).toMatchObject({ type: BibiBellaAtmosphere });
  expect(sources()).toEqual(expect.arrayContaining([bibiBellaAssets['bibi-bella.bibi.poses'],
    bibiBellaAssets['bibi-bella.bella.poses'], bibiBellaAssets['bibi-bella.leaf-cup']]));
});

test('moving scenery stays decorative while the external native action remains reachable', async () => {
  const next = jest.fn();
  await render(<View><BibiBellaSceneFallback {...props} />
    <Pressable accessibilityRole="button" accessibilityLabel="Next page" onPress={next}><Text>Next</Text></Pressable></View>);
  const scenery = screen.getByTestId('bibi-bella-scenery', hidden);
  expect(scenery.props.pointerEvents).toBe('none');
  expect(scenery.props.accessible).toBe(false);
  expect(scenery.props.accessibilityElementsHidden).toBe(true);
  expect(scenery.props.importantForAccessibility).toBe('no-hide-descendants');
  expect(within(scenery).queryAllByRole('button', hidden)).toHaveLength(0);
  await fireEvent.press(screen.getByRole('button', { name: 'Next page' }));
  expect(next).toHaveBeenCalledTimes(1);
});
