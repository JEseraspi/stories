import { expect, test } from '@jest/globals';

import type { SceneRect } from '@/layout/homeComposition';
import { sampleFirefly } from '@/scenes/fireflyMath';
import {
  getSettingsRoomEffectsLayout, sampleSettingsLamp, settingsFireflyEnvelope,
  settingsRoomEffectArtwork, settingsRoomSourceRect,
} from '@/scenes/settingsRoomEffectsMath';

function overlaps(a: SceneRect, b: SceneRect) {
  return a.x < b.x + b.width && a.x + a.width > b.x
    && a.y < b.y + b.height && a.y + a.height > b.y;
}

test('source anchors follow the same scaled/cropped image transform as native control guards', () => {
  const transform = { x: -74, y: -125, scale: 0.75 };
  const source = { x: 879, y: 442, width: 211, height: 176 };
  expect(settingsRoomSourceRect({
    x: transform.x + source.x * transform.scale,
    y: transform.y + source.y * transform.scale,
    width: source.width * transform.scale, height: source.height * transform.scale,
  }, transform)).toEqual(source);
  const layout = getSettingsRoomEffectsLayout({ width: 1200, height: 900, transform });
  expect(layout.lamp).toEqual({ x: 948, y: 738, radius: 140 });
  expect(layout.lampVisible).toBe(true);
});

test('every full firefly drift and halo stays inside landscape glass', () => {
  const artwork = settingsRoomEffectArtwork;
  const layout = getSettingsRoomEffectsLayout({ width: artwork.width, height: artwork.height,
    transform: { x: 0, y: 0, scale: 1 } });
  const flies = layout.panes.flatMap(pane => pane.flies);
  expect(flies.length).toBeGreaterThanOrEqual(8);
  expect(flies.length).toBeLessThanOrEqual(12);
  for (const { clip, flies: paneFlies } of layout.panes) {
    for (const fly of paneFlies) {
      for (let step = 0; step <= 256; step++) {
        const frame = sampleFirefly(fly, step / 256, true);
        expect(frame.x - fly.haloRadius).toBeGreaterThanOrEqual(clip.x - 1e-9);
        expect(frame.x + fly.haloRadius).toBeLessThanOrEqual(clip.x + clip.width + 1e-9);
        expect(frame.y - fly.haloRadius).toBeGreaterThanOrEqual(clip.y - 1e-9);
        expect(frame.y + fly.haloRadius).toBeLessThanOrEqual(clip.y + clip.height + 1e-9);
      }
    }
  }
});

test('protected native controls exclude complete paths and halos after scaling and cropping', () => {
  const transform = { x: -40, y: -20, scale: 0.9 };
  const protectedAreas = [{ x: 780, y: 100, width: 230, height: 360 },
    { x: 1020, y: 60, width: 130, height: 250 }];
  const layout = getSettingsRoomEffectsLayout({ width: 1400, height: 850, transform, protectedAreas });
  expect(layout.panes.flatMap(pane => pane.flies).length).toBeGreaterThan(0);
  for (const pane of layout.panes) for (const fly of pane.flies) {
    const sourceEnvelope = settingsFireflyEnvelope(fly);
    const screenEnvelope = { x: transform.x + sourceEnvelope.x * transform.scale,
      y: transform.y + sourceEnvelope.y * transform.scale,
      width: sourceEnvelope.width * transform.scale, height: sourceEnvelope.height * transform.scale };
    expect(protectedAreas.some(area => overlaps(area, screenEnvelope))).toBe(false);
    expect(screenEnvelope.x).toBeGreaterThanOrEqual(0);
    expect(screenEnvelope.y).toBeGreaterThanOrEqual(0);
    expect(screenEnvelope.x + screenEnvelope.width).toBeLessThanOrEqual(1400);
    expect(screenEnvelope.y + screenEnvelope.height).toBeLessThanOrEqual(850);
  }
});

test.each([
  { width: 844, height: 390, transform: { x: 0, y: 0, scale: 0.5 },
    card: { x: 40, y: 88, width: 340, height: 550 }, back: { x: 20, y: 16, width: 95, height: 56 } },
  { width: 1024, height: 768, transform: { x: -92, y: 0, scale: 0.816 },
    card: { x: 70, y: 100, width: 420, height: 650 }, back: { x: 20, y: 16, width: 95, height: 56 } },
])('landscape windows retain complete firefly paths beside the protected card at $width by $height',
  ({ width, height, transform, card, back }) => {
  const props = { width, height, transform };
  const layout = getSettingsRoomEffectsLayout({ ...props, protectedAreas: [card, back] });
  const flies = layout.panes.flatMap(pane => pane.flies);
  expect(flies.length).toBeGreaterThanOrEqual(2);
  for (const fly of flies) {
    const envelope = settingsFireflyEnvelope(fly);
    const screenEnvelope = { x: transform.x + envelope.x * transform.scale,
      y: transform.y + envelope.y * transform.scale,
      width: envelope.width * transform.scale, height: envelope.height * transform.scale };
    expect([card, back].some(area => overlaps(area, screenEnvelope))).toBe(false);
    expect(screenEnvelope.x + screenEnvelope.width).toBeLessThanOrEqual(width);
    expect(screenEnvelope.y + screenEnvelope.height).toBeLessThanOrEqual(height);
  }
  // Pending scene-wide measurements suppress every light path.
  const overprotected = getSettingsRoomEffectsLayout({ ...props,
    protectedAreas: [{ x: 0, y: 0, width, height }] });
  expect(overprotected.panes.flatMap(pane => pane.flies)).toHaveLength(0);
});

test('a pending full-surface control guard suppresses all effects and therefore their clocks', () => {
  const layout = getSettingsRoomEffectsLayout({ width: 1672, height: 941, transform: { x: 0, y: 0, scale: 1 },
    protectedAreas: [{ x: 0, y: 0, width: 1672, height: 941 }] });
  expect(layout.lampVisible).toBe(false);
  expect(layout.panes.flatMap(pane => pane.flies)).toEqual([]);
});

test('the amber bloom remains visible beyond the painted lamp face and stops when covered', () => {
  const x = 1070, y = 688, width = 60, height = 100, center = { x: 948, y: 738 }, radius = 140;
  // These windows show only the new outer bloom; both lamp centers and the
  // previous smaller halos lie off screen. Crop and guard share its transform.
  const props = { width, height, transform: { x: -x, y: -y, scale: 1 } };
  const layout = getSettingsRoomEffectsLayout(props);
  expect(layout.lamp).toEqual({ ...center, radius });
  expect(layout.lampVisible).toBe(true);
  expect(layout.lamp.x).toBeLessThan(x);
  expect(getSettingsRoomEffectsLayout({ ...props,
    protectedAreas: [{ x: 0, y: 0, width, height }] }).lampVisible).toBe(false);
  expect(getSettingsRoomEffectsLayout({ ...props,
    transform: { x: -center.x - radius - 1, y: -y, scale: 1 } }).lampVisible).toBe(false);
});

test('firefly loops join without teleporting or flashing', () => {
  const layout = getSettingsRoomEffectsLayout({ width: 1672, height: 941, transform: { x: 0, y: 0, scale: 1 } });
  for (const fly of layout.panes.flatMap(pane => pane.flies)) {
    const start = sampleFirefly(fly, 0, true);
    const end = sampleFirefly(fly, 1, true);
    expect(end.x).toBeCloseTo(start.x, 10);
    expect(end.y).toBeCloseTo(start.y, 10);
    expect(end.opacity).toBeCloseTo(start.opacity, 10);
  }
});

test('the lamp has a visible, smooth four-second light pulse and a steady reduced-motion glow', () => {
  const opacities = [];
  for (let step = 0; step <= 1000; step++) {
    const phase = step / 1000;
    opacities.push(sampleSettingsLamp(phase, true));
    expect(sampleSettingsLamp(phase + 0.5, true)).toBeCloseTo(sampleSettingsLamp(phase, true), 12);
    // Eight milliseconds of the shared eight-second clock cannot create a flash.
    expect(Math.abs(sampleSettingsLamp(phase + 0.001, true) - sampleSettingsLamp(phase, true))).toBeLessThan(0.005);
    expect(sampleSettingsLamp(phase, false)).toBe(0.2);
  }
  expect(Math.min(...opacities)).toBeCloseTo(0.1, 12);
  expect(Math.max(...opacities)).toBeCloseTo(0.88, 12);
  expect(sampleSettingsLamp(0.25, true) - sampleSettingsLamp(0, true)).toBeCloseTo(0.78);
  for (const phase of [0, 0.25, 0.5, 0.75, 1]) {
    expect(Math.abs(sampleSettingsLamp(phase + 0.0001, true) - sampleSettingsLamp(phase, true))).toBeLessThan(0.000001);
  }
});
