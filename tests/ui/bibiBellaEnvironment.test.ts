import { describe, expect, it } from '@jest/globals';

import { getBibiBellaComposition } from '@/layout/bibiBellaComposition';
import {
  bibiBellaLighting, bibiBellaProp, gardenCamera, gardenFlies, gardenFly, gardenLight,
  gardenLights, gardenRipple, gardenRipples, gardenStars,
} from '@/scenes/bibiBellaEnvironment';

const chapters = ['daisy-garden', 'dewdrop', 'evening-path', 'goodnight-promise'];

describe('Bibi and Bella source-space environment', () => {
  it.each([[400, 220], [640, 260], [820, 540], [1200, 600], [1800, 220], [300, 280]])(
    'camera overscan covers every edge of a %s by %s landscape pane throughout the loop', (width, height) => {
      for (const sceneId of chapters) {
        const { plate } = getBibiBellaComposition(width, height, sceneId);
        // Sampling includes all four camera extrema, not just its resting crop.
        for (let step = 0; step <= 96; step++) {
          const camera = gardenCamera(step / 96, true, width, height);
          expect(plate.x + camera.x).toBeLessThanOrEqual(0);
          expect(plate.y + camera.y).toBeLessThanOrEqual(0);
          expect(plate.x + plate.width + camera.x).toBeGreaterThanOrEqual(width);
          expect(plate.y + plate.height + camera.y).toBeGreaterThanOrEqual(height);
        }
        expect(plate.width / 1672).toBeCloseTo(plate.height / 940);
        // The painted foreground leaf spans source y=600..840. Keep feet over
        // that band even when the landscape stage is extremely short/wide.
        const baseline = height * 0.9;
        const scale = plate.height / 940;
        expect(plate.y + 600 * scale + height * 0.006).toBeLessThanOrEqual(baseline);
        expect(plate.y + 840 * scale).toBeGreaterThanOrEqual(baseline);
      }
    },
  );

  it('keeps complete lights, drifting glows and reflections in the painted source bounds', () => {
    for (const light of gardenLights) {
      expect(light.x - light.r).toBeGreaterThanOrEqual(0);
      expect(light.x + light.r).toBeLessThanOrEqual(1672);
      expect(light.y - light.r).toBeGreaterThanOrEqual(0);
      expect(light.y + light.r).toBeLessThanOrEqual(940);
    }
    for (const star of gardenStars) {
      expect(star.x - 22).toBeGreaterThanOrEqual(0);
      expect(star.x + 22).toBeLessThanOrEqual(1672);
      expect(star.y - 22).toBeGreaterThanOrEqual(0);
      expect(star.y + 22).toBeLessThanOrEqual(940);
    }
    for (const sceneId of chapters) for (let step = 0; step <= 96; step++) {
      for (let index = 0; index < gardenFlies.length; index++) {
        const fly = gardenFly(step / 96, true, index, sceneId);
        expect(fly.x - 14).toBeGreaterThanOrEqual(0);
        expect(fly.x + 14).toBeLessThanOrEqual(1672);
        expect(fly.y - 14).toBeGreaterThanOrEqual(0);
        expect(fly.y + 14).toBeLessThanOrEqual(940);
        expect(fly.opacity).toBeGreaterThanOrEqual(0);
        expect(fly.opacity).toBeLessThanOrEqual(1);
      }
      for (let index = 0; index < gardenRipples.length; index++) {
        const ripple = gardenRipples[index]!;
        const sample = gardenRipple(step / 96, true, index);
        // Reflections stay within the pond area, above the foreground leaf.
        expect(ripple.x - ripple.width * sample.scale).toBeGreaterThan(770);
        expect(ripple.x + ripple.width * sample.scale).toBeLessThan(1390);
        expect(ripple.y - 3 * sample.scale).toBeGreaterThan(360);
        expect(ripple.y + 3 * sample.scale).toBeLessThan(610);
        expect(sample.opacity).toBeGreaterThanOrEqual(0);
        expect(sample.opacity).toBeLessThanOrEqual(1);
      }
    }
  });

  it('loops camera, lights and flies continuously and conceals each reflection reset', () => {
    const first = gardenCamera(0, true, 900, 450);
    const last = gardenCamera(1, true, 900, 450);
    expect(last.x).toBeCloseTo(first.x);
    expect(last.y).toBeCloseTo(first.y);
    for (const sceneId of chapters) for (let index = 0; index < gardenFlies.length; index++) {
      const start = gardenFly(0, true, index, sceneId);
      const end = gardenFly(1, true, index, sceneId);
      expect(end.x).toBeCloseTo(start.x);
      expect(end.y).toBeCloseTo(start.y);
      expect(end.opacity).toBeCloseTo(start.opacity);
      expect(gardenLight(1, true, index, sceneId)).toBeCloseTo(gardenLight(0, true, index, sceneId));
    }
    for (let index = 0; index < gardenRipples.length; index++) {
      const seam = 1 - index * 0.23;
      expect(gardenRipple(seam - 0.000001, true, index).opacity).toBeLessThan(0.00001);
      expect(gardenRipple(seam + 0.000001, true, index).opacity).toBeLessThan(0.00001);
    }
  });

  it('makes reduced-motion scenery and outcome props independent of every running clock', () => {
    for (const sceneId of chapters) for (const clock of [0, 0.25, 0.9, 12.3, Number.NaN]) {
      expect(gardenCamera(clock, false, 800, 400)).toEqual({ x: 0, y: 0 });
      for (let index = 0; index < gardenFlies.length; index++) {
        expect(gardenFly(clock, false, index, sceneId)).toEqual(gardenFly(0, false, index, sceneId));
        expect(gardenLight(clock, false, index, sceneId)).toBe(gardenLight(0, false, index, sceneId));
      }
      for (let index = 0; index < gardenRipples.length; index++) {
        expect(gardenRipple(clock, false, index)).toEqual(gardenRipple(0, false, index));
      }
      for (const choice of ['share-dewdrop', 'leaf-cup', 'blow-kiss']) {
        expect(bibiBellaProp(clock, false, choice)).toEqual(bibiBellaProp(1, false, choice));
      }
    }
    expect(bibiBellaProp(0, false, 'share-dewdrop').dropScale).toBeLessThan(1);
    expect(bibiBellaProp(0, false, 'leaf-cup').cupOpacity).toBe(1);
    expect(bibiBellaProp(0, false, 'blow-kiss').kissOpacity).toBeGreaterThan(0);
  });

  it('gives all chapters distinct lighting and quiets the goodnight garden', () => {
    expect(new Set(chapters.map(bibiBellaLighting)).size).toBe(4);
    const rest = gardenFlies[0]!;
    const garden = gardenFly(0.25, true, 0, 'daisy-garden');
    const night = gardenFly(0.25, true, 0, 'goodnight-promise');
    expect(Math.abs(night.x - rest.x)).toBeLessThan(Math.abs(garden.x - rest.x));
    expect(gardenLight(0.25, true, 0, 'goodnight-promise')).toBeLessThan(gardenLight(0.25, true, 0, 'daisy-garden'));
  });
});
