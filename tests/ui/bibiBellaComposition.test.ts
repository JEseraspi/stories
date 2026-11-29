import { describe, expect, it } from '@jest/globals';

import { bibiBellaPoseFrame, getBibiBellaComposition } from '@/layout/bibiBellaComposition';

describe('Bibi and Bella scene presentation', () => {
  it.each([[640, 260], [820, 540], [1200, 600], [400, 220]])('keeps full character frames inside %s × %s', (width, height) => {
    const composition = getBibiBellaComposition(width, height);
    for (const rect of [composition.bibi, composition.bella]) {
      expect(rect.x).toBeGreaterThanOrEqual(0);
      expect(rect.y).toBeGreaterThanOrEqual(0);
      expect(rect.x + rect.width).toBeLessThanOrEqual(width);
      expect(rect.y + rect.height).toBeLessThanOrEqual(height);
      expect(rect.y + rect.height * 478 / 512).toBeCloseTo(composition.baseline);
    }
    expect(composition.plate.width).toBeGreaterThanOrEqual(width);
    expect(composition.plate.height).toBeGreaterThanOrEqual(height);
  });

  it('safely ignores invalid window measurements', () => {
    const composition = getBibiBellaComposition(Number.NaN, -20);
    expect(composition.bibi.width).toBe(0);
    expect(composition.width).toBe(0);
    expect(composition.height).toBe(0);
  });

  it('provides static reduced-motion feedback without a visual completion dependency', () => {
    expect(bibiBellaPoseFrame(0.67, 0.4, false, 'daisy-garden', 'wave', 'bibi')).toBe(8);
    expect(bibiBellaPoseFrame(0.67, 0.4, false, 'goodnight-promise', 'wave-goodnight', 'bibi')).toBe(12);
    expect(bibiBellaPoseFrame(0, 1, false, 'goodnight-promise', undefined, 'bella', true)).toBe(12);
  });

  it('uses the real registered hello pose and returns to rest', () => {
    expect(bibiBellaPoseFrame(0, 0, true, 'daisy-garden', 'wave', 'bibi')).toBe(0);
    expect(bibiBellaPoseFrame(0, 0.4, true, 'daisy-garden', 'wave', 'bibi')).toBe(8);
    expect(bibiBellaPoseFrame(0, 1, true, 'daisy-garden', 'wave', 'bibi')).toBe(0);
    expect(bibiBellaPoseFrame(0, 0.4, true, 'evening-path', 'flutter', 'bibi')).toBe(0);
    expect(bibiBellaPoseFrame(0, 0.4, true, 'evening-path', 'flutter', 'bella')).toBe(8);
  });

  it('staggered blinks do not blink both friends at once', () => {
    expect(bibiBellaPoseFrame(0.67, 1, true, 'daisy-garden', undefined, 'bibi')).toBe(4);
    expect(bibiBellaPoseFrame(0.67, 1, true, 'daisy-garden', undefined, 'bella')).toBe(0);
    expect(bibiBellaPoseFrame(0.36, 1, true, 'daisy-garden', undefined, 'bella')).toBe(4);
  });

  it('waves goodbye before settling into the supplied cozy pose', () => {
    for (const character of ['bibi', 'bella'] as const) {
      expect(bibiBellaPoseFrame(0, 0, true, 'goodnight-promise', 'wave-goodnight', character, true)).toBe(0);
      expect(bibiBellaPoseFrame(0, 0.3, true, 'goodnight-promise', 'wave-goodnight', character, true)).toBe(8);
      expect(bibiBellaPoseFrame(0, 0.64, true, 'goodnight-promise', 'wave-goodnight', character, true)).toBe(0);
      expect(bibiBellaPoseFrame(0, 1, true, 'goodnight-promise', 'wave-goodnight', character, true)).toBe(12);
      expect(bibiBellaPoseFrame(0, 0, true, 'goodnight-promise', 'blow-kiss', character)).toBe(0);
      expect(bibiBellaPoseFrame(0, 0.8, true, 'goodnight-promise', 'blow-kiss', character)).toBe(12);
    }
  });

  it('acknowledges sipping in turn and retains the shared cozy outcome', () => {
    expect(bibiBellaPoseFrame(0, 0.3, true, 'dewdrop', 'share-dewdrop', 'bibi')).toBeGreaterThan(8);
    expect(bibiBellaPoseFrame(0, 0.3, true, 'dewdrop', 'share-dewdrop', 'bella')).toBe(0);
    expect(bibiBellaPoseFrame(0, 1, true, 'dewdrop', 'share-dewdrop', 'bella')).toBe(12);
    expect(bibiBellaPoseFrame(0, 0.4, false, 'dewdrop', 'leaf-cup', 'bibi')).toBe(12);
  });

  it('never selects unused atlas cells throughout a full motion cycle', () => {
    for (const choice of ['wave', 'buzz', 'share-dewdrop', 'leaf-cup', 'walk', 'flutter', 'wave-goodnight', 'blow-kiss'])
      for (let step = 0; step <= 100; step++) for (const character of ['bibi', 'bella'] as const) {
      const scene = choice.includes('goodnight') || choice === 'blow-kiss' ? 'goodnight-promise' : 'daisy-garden';
      const frame = bibiBellaPoseFrame(step / 100, step / 100, true, scene, choice, character);
      expect(Number.isInteger(frame)).toBe(true);
      expect(frame).toBeGreaterThanOrEqual(0);
      expect(frame).toBeLessThanOrEqual(12);
    }
  });
});
