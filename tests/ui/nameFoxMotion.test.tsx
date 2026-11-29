import { expect, test } from '@jest/globals';

import {
  nameFoxBreathAmplitude, nameFoxInvitationOpacity, nameFoxMotionFrame, nameFoxPawBaseline,
} from '@/scenes/nameFoxMotion';

test('the invitation waits after foregrounding, holds the real raised-paw pose, and returns to idle', () => {
  expect(nameFoxInvitationOpacity(0)).toBe(0);
  expect(nameFoxInvitationOpacity(0.6)).toBe(0);
  expect(nameFoxInvitationOpacity(0.625)).toBeCloseTo(0.5);
  expect(nameFoxInvitationOpacity(0.65)).toBe(1);
  expect(nameFoxInvitationOpacity(0.78)).toBe(1);
  expect(nameFoxInvitationOpacity(0.81)).toBeCloseTo(0.5);
  expect(nameFoxInvitationOpacity(0.84)).toBe(0);
  expect(nameFoxInvitationOpacity(1)).toBe(0);
});

test('recurring raised-paw fades are bounded and continuous, including the loop seam', () => {
  const values = Array.from({ length: 1201 }, (_, index) => nameFoxInvitationOpacity(index / 1200));
  expect(values.every(value => value >= 0 && value <= 1)).toBe(true);
  expect(values[0]).toBe(values[1200]);
  for (let index = 1; index < values.length; index++) {
    expect(Math.abs(values[index]! - values[index - 1]!)).toBeLessThan(0.03);
  }
});

test('one-shot welcome takes priority while a full greeting settles the body and uses one pose', () => {
  expect(nameFoxMotionFrame(1, 0.1, 0.8, true).greeting).toBe(0.8);
  expect(nameFoxMotionFrame(1, 0.7, 0.2, true)).toEqual({ breath: 0, lean: 0, greeting: 1 });
  expect(nameFoxMotionFrame(1, 0.1, 1, true)).toEqual({ breath: 0, lean: 0, greeting: 1 });
});

test('idle breathing reaches a visible 3.8 percent and the lean stays under two degrees', () => {
  const idle = nameFoxMotionFrame(1, 0.25, 0, true);
  expect(1 + idle.breath * nameFoxBreathAmplitude).toBeCloseTo(1.038);
  expect(idle.lean * 180 / Math.PI).toBeCloseTo(1.8);
  for (let index = 0; index <= 100; index++) {
    const frame = nameFoxMotionFrame(index / 100, index / 100, 0, true);
    expect(frame.breath).toBeGreaterThanOrEqual(0);
    expect(frame.breath).toBeLessThanOrEqual(1);
    expect(Math.abs(frame.lean)).toBeLessThanOrEqual(Math.PI / 100);
  }
});

test('grounded scaling and torso lean preserve every paw position on the authored baseline', () => {
  const pivot = { x: 0.5, y: nameFoxPawBaseline };
  for (const phase of [0.1, 0.25, 0.5, 0.7, 0.9]) {
    const frame = nameFoxMotionFrame(1, phase, 0, true);
    const scaleY = 1 + frame.breath * nameFoxBreathAmplitude;
    for (const pawX of [0.51, 0.64, 0.73, 0.82]) {
      const scaledY = pivot.y + (nameFoxPawBaseline - pivot.y) * scaleY;
      const shearedX = pawX + Math.tan(frame.lean) * (scaledY - pivot.y);
      expect(scaledY).toBe(nameFoxPawBaseline);
      expect(shearedX).toBe(pawX);
    }
  }
});

test('reduced motion remains static even when passed running clocks or an interrupted welcome', () => {
  for (const phase of [0, 0.25, 0.65, 0.7, 0.81, 1]) {
    expect(nameFoxMotionFrame(1, phase, 0.8, false)).toEqual({ breath: 0, lean: 0, greeting: 0 });
  }
});

test('an unavailable greeting source keeps the idle image visible throughout its invitation window', () => {
  for (const phase of [0.625, 0.7, 0.81]) {
    const frame = nameFoxMotionFrame(1, phase, 1, true, false);
    expect(frame.greeting).toBe(0);
    expect(frame.breath).toBe(1);
  }
});
