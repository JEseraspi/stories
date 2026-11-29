import { beforeEach, expect, jest, test } from '@jest/globals';
import * as Skia from '@shopify/react-native-skia';
import { render } from '@testing-library/react-native';
import { createElement, type ReactElement, type ReactNode } from 'react';
import type { SharedValue } from 'react-native-reanimated';

import { motion } from '@/scenes/motion';
import { CharacterPoseStrip } from '@/scenes/CharacterPoseStrip';
import { characterPoseAt } from '@/scenes/characterPoseMath';
import { SettingsOwl } from '@/scenes/SettingsOwl';
import {
  getSettingsOwlPlacement, settingsOwlBlinkOpacity, settingsOwlBlinkPeriod, settingsOwlEyeMask,
  settingsOwlFrame, settingsOwlIsVisible, settingsOwlMotionFrame, type SettingsOwlFrame,
} from '@/scenes/settingsOwlMath';
import * as AmbientCycle from '@/scenes/useAmbientCycle';

// Inspect scene ownership/geometry only; this is not a GPU or device check.
jest.mock('@shopify/react-native-skia', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    Group: jest.fn(({ children }: { children?: ReactNode }) => React.createElement(View, {}, children)),
    Image: jest.fn(() => null),
    Shadow: jest.fn(() => null),
    vec: (x: number, y: number) => ({ x, y }),
  };
});
jest.mock('@/scenes/CharacterPoseStrip', () => ({ CharacterPoseStrip: jest.fn(() => null) }));

const frame: SettingsOwlFrame = { width: 800, height: 1000,
  feet: { x: 0.5, y: 0.94 }, eyes: [
    { x: 0.3, y: 0.25, rx: 0.1, ry: 0.12 },
    { x: 0.7, y: 0.25, rx: 0.1, ry: 0.12 },
  ] };

beforeEach(() => {
  jest.spyOn(AmbientCycle, 'useAmbientCycle').mockImplementation((enabled, duration) => ({
    value: enabled ? (duration === motion.owlBreath ? 1 : 5680 / settingsOwlBlinkPeriod) : 0,
  }) as SharedValue<number>);
});

test('the owl has two short, smooth blinks with long open-eye intervals and no loop seam', () => {
  const runs: { start: number; end: number }[] = [];
  const values: number[] = [];
  let largestStep = 0;
  let start: number | null = null;
  let previous = settingsOwlBlinkOpacity(0);
  for (let elapsed = 0; elapsed <= settingsOwlBlinkPeriod; elapsed++) {
    const opacity = settingsOwlBlinkOpacity(elapsed / settingsOwlBlinkPeriod);
    values.push(opacity);
    largestStep = Math.max(largestStep, Math.abs(opacity - previous));
    if (opacity > 0 && start === null) start = elapsed;
    if (opacity === 0 && start !== null) {
      runs.push({ start, end: elapsed });
      start = null;
    }
    previous = opacity;
  }
  expect(Math.min(...values)).toBeGreaterThanOrEqual(0);
  expect(Math.max(...values)).toBeLessThanOrEqual(1);
  expect(largestStep).toBeLessThan(0.015);
  expect(runs).toHaveLength(2);
  for (const run of runs) {
    expect(run.end - run.start).toBeGreaterThanOrEqual(190);
    expect(run.end - run.start).toBeLessThanOrEqual(210);
    expect(settingsOwlBlinkOpacity((run.start + 80) / settingsOwlBlinkPeriod)).toBe(1);
  }
  const gaps = [runs[1]!.start - runs[0]!.start,
    settingsOwlBlinkPeriod + runs[0]!.start - runs[1]!.start];
  gaps.forEach(gap => {
    expect(gap).toBeGreaterThanOrEqual(5000);
    expect(gap).toBeLessThanOrEqual(9000);
  });
  expect(settingsOwlBlinkOpacity(0)).toBe(0);
  expect(settingsOwlBlinkOpacity(1)).toBe(0);
  expect(settingsOwlBlinkOpacity(0.2)).toBe(0);
});

test('subtle breathing stays within a one-percent torso height change', () => {
  expect(motion.owlBreath).toBeGreaterThanOrEqual(4000);
  expect(motion.owlBreath).toBeLessThanOrEqual(6000);
  for (let step = 0; step <= 100; step++) {
    const pose = settingsOwlMotionFrame(step / 100, 0, true);
    expect(pose.scaleX).toBeGreaterThanOrEqual(1);
    expect(pose.scaleX).toBeLessThanOrEqual(1.004);
    expect(pose.scaleY).toBeGreaterThanOrEqual(1);
    expect(pose.scaleY).toBeLessThanOrEqual(1.01);
  }
  expect(settingsOwlMotionFrame(1, 0, true)).toMatchObject({ scaleX: 1.004, scaleY: 1.01 });
});

test('reduced motion or disabled Gentle motion restores the original open-eye pose immediately', () => {
  for (const breath of [0, 0.5, 1]) for (const blink of [0, 5680 / settingsOwlBlinkPeriod, 0.9, 1]) {
    expect(settingsOwlMotionFrame(breath, blink, false)).toEqual({ scaleX: 1, scaleY: 1, eyelids: 0 });
  }
});

test('a missing closed-eye image keeps the idle eyes visible without disabling breathing', () => {
  expect(settingsOwlMotionFrame(1, 5680 / settingsOwlBlinkPeriod, true, false))
    .toEqual({ scaleX: 1.004, scaleY: 1.01, eyelids: 0 });
  expect(settingsOwlMotionFrame(1, 5680 / settingsOwlBlinkPeriod, true, true).eyelids).toBe(1);
});

test('eye masks stay normalized when artwork pixel density changes', () => {
  const mask = settingsOwlEyeMask(frame);
  expect(mask.match(/ Z/g)).toHaveLength(2);
  expect(settingsOwlEyeMask({ ...frame, width: 1600, height: 2000 })).toBe(mask);
});

test('the owl uses full-canvas padding and the landscape book/feet anchor', () => {
  const feet = { x: 1315, y: 758 };
  const bodyWidth = 246;
  const { rect, visibleBody, patch } = getSettingsOwlPlacement();
  expect(rect.width).toBeGreaterThan(bodyWidth);
  expect(rect.width).toBe(rect.height);
  expect(visibleBody.width).toBeCloseTo(bodyWidth);
  expect(rect.x + settingsOwlFrame.feet.x * rect.width).toBeCloseTo(feet.x, 10);
  expect(rect.y + settingsOwlFrame.feet.y * rect.height).toBeCloseTo(feet.y, 10);
  // The old complete silhouette sits well inside the opaque restoration,
  // away from the six-pixel feathered edge.
  expect(visibleBody.x - patch.x).toBeGreaterThan(18);
  expect(visibleBody.y - patch.y).toBeGreaterThan(18);
  expect(patch.x + patch.width - visibleBody.x - visibleBody.width).toBeGreaterThan(18);
  expect(patch.y + patch.height - visibleBody.y - visibleBody.height).toBeGreaterThan(18);
});

test('owl clocks stop when cropped away or completely covered, including a covered exposed sliver', () => {
  const body = { x: 100, y: 100, width: 200, height: 200 };
  expect(settingsOwlIsVisible(body, { x: 0, y: 0, width: 100, height: 100 })).toBe(false);
  expect(settingsOwlIsVisible(body, { x: 0, y: 0, width: 400, height: 400 })).toBe(true);
  expect(settingsOwlIsVisible(body, { x: 0, y: 0, width: 400, height: 400 },
    [{ x: 90, y: 90, width: 220, height: 220 }])).toBe(false);
  expect(settingsOwlIsVisible(body, { x: 200, y: 200, width: 200, height: 200 },
    [{ x: 195, y: 195, width: 110, height: 110 }])).toBe(false);
  expect(settingsOwlIsVisible(body, { x: 0, y: 0, width: 400, height: 400 },
    [{ x: 100, y: 100, width: 150, height: 200 }])).toBe(true);
});

test.each([{ x: 350, y: 840, width: 280, height: 350 },
  { x: -12, y: 500, width: 400, height: 500 }])(
  'the scene keeps idle and clipped eyelids inside one feet-anchored breathing group: %s', async rect => {
    const idle = { asset: 'idle' } as unknown as Skia.SkImage;
    const closed = { asset: 'closed' } as unknown as Skia.SkImage;
    await render(createElement(SettingsOwl, { idle, closed, rect, frame, motionEnabled: true }));
    const groups = jest.mocked(Skia.Group).mock.calls.map(([props]) => props);
    expect(groups).toHaveLength(3);
    expect(groups[0]!.transform).toEqual([{ translateX: rect.x }, { translateY: rect.y },
      { scaleX: rect.width }, { scaleY: rect.height }]);
    expect(groups[1]!.origin).toEqual(frame.feet);
    expect(groups[1]!.transform).toMatchObject({ value: [{ scaleX: 1.004 }, { scaleY: 1.01 }] });
    expect(groups[2]!.clip).toBe(settingsOwlEyeMask(frame));
    expect(groups[2]!.opacity).toMatchObject({ value: 1 });
    // Both images are children of the same grounded group; closed is never
    // rendered as a whole-body replacement that could move feet or feathers.
    const bodyChildren = groups[1]!.children as readonly { props: Record<string, unknown> }[];
    expect(bodyChildren[0]!.props.image).toBe(idle);
    expect(bodyChildren[1]!.props.clip).toBe(settingsOwlEyeMask(frame));
    const images = jest.mocked(Skia.Image).mock.calls.map(([props]) => props);
    expect(images.map(image => image.image)).toEqual([idle, closed]);
    for (const image of images) expect(image).toEqual(expect.objectContaining({ x: 0, y: 0, width: 1, height: 1 }));
    // Cast one silhouette shadow from the idle PNG alpha. Eyelid overlays must
    // not cast a second shadow or create a rectangular group shadow.
    expect((images[0]!.children as ReactElement).type).toBe(Skia.Shadow);
    expect(images[1]!.children).toBeUndefined();
  },
);

test('the scene disables all clocks with motion off and requires each optional image for its own clock', async () => {
  const idle = { asset: 'idle' } as unknown as Skia.SkImage;
  const closed = { asset: 'closed' } as unknown as Skia.SkImage;
  const rect = { x: 10, y: 10, width: 280, height: 350 };
  const { rerender } = await render(createElement(SettingsOwl, { idle, closed, rect, frame, motionEnabled: false }));
  expect(AmbientCycle.useAmbientCycle).toHaveBeenNthCalledWith(1, false, motion.owlBreath);
  expect(AmbientCycle.useAmbientCycle).toHaveBeenNthCalledWith(2, false, settingsOwlBlinkPeriod, 'loop');
  expect(AmbientCycle.useAmbientCycle).toHaveBeenNthCalledWith(3, false, motion.characterCuriosity, 'loop');
  await rerender(createElement(SettingsOwl, { idle, closed: null, rect, frame, motionEnabled: true }));
  expect(AmbientCycle.useAmbientCycle).toHaveBeenNthCalledWith(4, true, motion.owlBreath);
  expect(AmbientCycle.useAmbientCycle).toHaveBeenNthCalledWith(5, false, settingsOwlBlinkPeriod, 'loop');
  expect(AmbientCycle.useAmbientCycle).toHaveBeenNthCalledWith(6, false, motion.characterCuriosity, 'loop');
});

test('authored curiosity stays in the feet-anchored group and suppresses mismatched resting eyelids', async () => {
  const idle = { asset: 'idle' } as unknown as Skia.SkImage;
  const closed = { asset: 'closed' } as unknown as Skia.SkImage;
  const curious = { asset: 'curious' } as unknown as Skia.SkImage;
  const activePhase = Array.from({ length: 1001 }, (_, i) => i / 1000)
    .find(phase => !characterPoseAt(phase, true).resting)!;
  expect(activePhase).toBeDefined();
  jest.mocked(AmbientCycle.useAmbientCycle).mockImplementation((enabled, duration) => ({
    value: !enabled ? 0 : duration === motion.owlBreath ? 1
      : duration === motion.characterCuriosity ? activePhase : 5680 / settingsOwlBlinkPeriod,
  }) as SharedValue<number>);
  const rect = { x: 10, y: 10, width: 280, height: 350 };
  const { rerender } = await render(createElement(SettingsOwl,
    { idle, closed, curious, rect, frame, motionEnabled: true }));
  expect(jest.mocked(CharacterPoseStrip).mock.lastCall?.[0]).toMatchObject({ image: curious, enabled: true });
  const groups = jest.mocked(Skia.Group).mock.calls.map(([props]) => props);
  expect(groups[1]!.origin).toEqual(frame.feet);
  expect(groups[2]!.opacity).toMatchObject({ value: 0 });
  expect(jest.mocked(Skia.Image).mock.calls.map(([props]) => props.image)).toEqual([closed]);
  expect(AmbientCycle.useAmbientCycle).toHaveBeenNthCalledWith(3, true, motion.characterCuriosity, 'loop');

  await rerender(createElement(SettingsOwl, { idle, closed, curious, rect, frame, motionEnabled: false }));
  expect(jest.mocked(CharacterPoseStrip).mock.lastCall?.[0].enabled).toBe(false);
  expect(AmbientCycle.useAmbientCycle).toHaveBeenNthCalledWith(6, false, motion.characterCuriosity, 'loop');
  expect(jest.mocked(Skia.Group).mock.lastCall?.[0].opacity).toMatchObject({ value: 0 });
});
