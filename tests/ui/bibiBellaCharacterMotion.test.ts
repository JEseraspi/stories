import { describe, expect, it } from '@jest/globals';

import { bibiBellaCharacterMotion as motion } from '@/scenes/bibiBellaCharacterMotion';

const choices = ['wave', 'buzz', 'share-dewdrop', 'leaf-cup', 'walk', 'flutter', 'wave-goodnight', 'blow-kiss'];
const sceneFor = (choice: string) => choice.includes('goodnight') || choice === 'blow-kiss' ? 'goodnight-promise'
  : choice === 'walk' || choice === 'flutter' ? 'evening-path'
    : choice === 'share-dewdrop' || choice === 'leaf-cup' ? 'dewdrop' : 'daisy-garden';

describe('Bibi and Bella character movement', () => {
  it('keeps all eight authored outcomes within the protected motion allowance', () => {
    for (const choice of choices) for (const character of ['bibi', 'bella'] as const) {
      for (let step = 0; step <= 60; step++) {
        const pose = motion(step / 60, step / 19, step / 60, true, sceneFor(choice), choice, character, 400);
        expect(Math.abs(pose.x)).toBeLessThanOrEqual(400 * 0.12);
        expect(Math.abs(pose.y)).toBeLessThanOrEqual(400 * 0.1);
        expect(Math.abs(pose.rotation)).toBeLessThanOrEqual(0.055);
        expect(pose.scaleX).toBeGreaterThan(0.99);
        expect(pose.scaleY).toBeGreaterThan(0.98);
        expect(pose.shadowScale).toBeGreaterThanOrEqual(0.7);
        expect(pose.shadowOpacity).toBeGreaterThanOrEqual(0.17);
        for (const value of Object.values(pose)) expect(Number.isFinite(value)).toBe(true);
      }
    }
  });

  it('keeps reduced-motion outcomes independent of every visual clock', () => {
    for (const choice of choices) for (const character of ['bibi', 'bella'] as const) {
      const first = motion(0, 0, 0, false, sceneFor(choice), choice, character, 300);
      expect(motion(0.8, 0.7, 0.4, false, sceneFor(choice), choice, character, 300)).toEqual(first);
      expect(first.rotation).toBe(0);
      expect(first.scaleX).toBe(1);
      expect(first.scaleY).toBe(1);
    }
  });

  it('gives each insect a staggered, seamless hover and settles down at bedtime', () => {
    const sample = (character: 'bibi' | 'bella', scene = 'daisy-garden') => motion(0.2, 0.3, 1, true, scene, undefined, character, 300);
    expect(sample('bibi').y).not.toBe(sample('bella').y);
    expect(Math.abs(sample('bella', 'goodnight-promise').y)).toBeLessThan(Math.abs(sample('bella').y));
    expect(Math.abs(sample('bella', 'goodnight-promise').rotation)).toBeLessThan(Math.abs(sample('bella').rotation));
    for (const character of ['bibi', 'bella'] as const) {
      const start = motion(0, 0, 1, true, 'daisy-garden', undefined, character, 300);
      const end = motion(1, 1, 1, true, 'daisy-garden', undefined, character, 300);
      for (const key of Object.keys(start) as (keyof typeof start)[]) expect(end[key]).toBeCloseTo(start[key], 8);
    }
  });

  it('makes Bella lead the hello while Bibi leads the soft buzz', () => {
    const waveBibi = motion(0, 0, 0.5, true, 'daisy-garden', 'wave', 'bibi', 300);
    const waveBella = motion(0, 0, 0.5, true, 'daisy-garden', 'wave', 'bella', 300);
    expect(Math.abs(waveBella.rotation)).toBeGreaterThan(Math.abs(waveBibi.rotation));
    const bibiIdle = motion(0, 0, 0.5, true, 'daisy-garden', undefined, 'bibi', 300);
    const bibiBuzz = motion(0, 0, 0.5, true, 'daisy-garden', 'buzz', 'bibi', 300);
    expect(bibiBuzz.y).toBeLessThan(bibiIdle.y - 15);
  });

  it('takes turns leaning toward the shared sip and keeps the cup between friends', () => {
    const earlyBibi = motion(0, 0, 0.27, true, 'dewdrop', 'share-dewdrop', 'bibi', 300);
    const earlyBella = motion(0, 0, 0.27, true, 'dewdrop', 'share-dewdrop', 'bella', 300);
    const lateBibi = motion(0, 0, 0.73, true, 'dewdrop', 'share-dewdrop', 'bibi', 300);
    const lateBella = motion(0, 0, 0.73, true, 'dewdrop', 'share-dewdrop', 'bella', 300);
    expect(earlyBibi.x).toBeGreaterThan(Math.abs(earlyBella.x));
    expect(Math.abs(lateBella.x)).toBeGreaterThan(lateBibi.x);
    expect(motion(0, 0, 0.5, true, 'dewdrop', 'leaf-cup', 'bibi', 300).x).toBeGreaterThan(0);
    expect(motion(0, 0, 0.5, true, 'dewdrop', 'leaf-cup', 'bella', 300).x).toBeLessThan(0);
  });

  it('travels together with the chosen guide leading and retains the destination', () => {
    expect(motion(0, 0, 0.3, true, 'evening-path', 'walk', 'bibi', 300).x)
      .toBeGreaterThan(motion(0, 0, 0.3, true, 'evening-path', 'walk', 'bella', 300).x);
    expect(motion(0, 0, 0.3, true, 'evening-path', 'flutter', 'bella', 300).x)
      .toBeGreaterThan(motion(0, 0, 0.3, true, 'evening-path', 'flutter', 'bibi', 300).x);
    for (const choice of ['walk', 'flutter']) for (const character of ['bibi', 'bella'] as const) {
      const atEnd = motion(0, 0, 1, true, 'evening-path', choice, character, 300);
      const beforeEnd = motion(0, 0, 0.99999, true, 'evening-path', choice, character, 300);
      const still = motion(0, 0, 0, false, 'evening-path', choice, character, 300);
      expect(atEnd.x).toBeGreaterThan(15);
      expect(beforeEnd.x).toBeCloseTo(atEnd.x, 5);
      expect(beforeEnd.y).toBeCloseTo(atEnd.y, 5);
      expect(still.x).toBe(atEnd.x);
    }
  });

  it('gives both goodnight choices one calm action and no continuing reaction movement', () => {
    for (const choice of ['wave-goodnight', 'blow-kiss']) {
      const action = motion(0, 0, 0.3, true, 'goodnight-promise', choice, 'bibi', 300);
      const settled = motion(0, 0, 1, true, 'goodnight-promise', choice, 'bibi', 300);
      expect(Math.abs(action.rotation)).toBeGreaterThan(0.01);
      expect(settled.x).toBeCloseTo(0, 8);
      expect(settled.rotation).toBeCloseTo(0, 8);
    }
  });

  it('ignores invalid clocks and dimensions without emitting non-finite transforms', () => {
    const pose = motion(Number.NaN, Number.POSITIVE_INFINITY, Number.NaN, true, 'evening-path', 'flutter', 'bella', Number.NaN);
    for (const value of Object.values(pose)) expect(Number.isFinite(value)).toBe(true);
    expect(pose.x).toBe(0);
    expect(pose.y).toBeCloseTo(0, 8);
  });
});
