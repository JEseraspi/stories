import { expect, test } from '@jest/globals';

import { getStorybookComposition } from '@/layout/storybookComposition';

test.each([[1366, 768], [1593, 1053], [1920, 1080], [2560, 1440]])(
  'wide %i by %i landscapes fit three books beside an inset reading panel', (width, height) => {
    const composition = getStorybookComposition({ width, height });
    const { layout } = composition;
    expect(composition.sidebar).toBe(true);
    expect(layout.tileWidth * 3 + layout.gap * 2 + layout.padding * 2).toBeCloseTo(layout.shelfViewportWidth);
    expect(layout.bookWidth).toBeGreaterThan(0);
    expect(layout.bookWidth).toBeLessThanOrEqual(layout.tileWidth);
    expect(layout.shelfViewportWidth + composition.panelWidth).toBeCloseTo(composition.sceneWidth);
    expect(composition.panelTop).toBeGreaterThan(0);
    expect(composition.panelTop + composition.panelHeight).toBeLessThanOrEqual(composition.sceneHeight);
    expect(composition.fox.x).toBeGreaterThanOrEqual(0);
    expect(composition.fox.x + composition.fox.width).toBeLessThanOrEqual(layout.shelfViewportWidth);
    expect(composition.fox.y + composition.fox.height).toBeLessThanOrEqual(composition.canvasHeight);
  },
);

test.each([[568, 320], [667, 375], [844, 390], [1024, 500]])(
  'short %i by %i landscapes retain native control space through scrolling', (width, height) => {
    const composition = getStorybookComposition({ width, height });
    expect(composition.sidebar).toBe(false);
    expect(composition.layout.shelfViewportWidth).toBe(composition.sceneWidth);
    expect(composition.canvasHeight).toBeGreaterThan(composition.sceneHeight);
    expect(composition.canvasHeight).toBeGreaterThanOrEqual(composition.shelfTop + composition.layout.shelfHeight);
    expect(composition.panelWidth).toBeLessThan(composition.sceneWidth);
    expect(composition.layout.bookWidth).toBeGreaterThan(0);
  },
);

test('enlarged system text switches an open wide composition to the modal presentation', () => {
  const ordinary = getStorybookComposition({ width: 1593, height: 1053 });
  const enlarged = getStorybookComposition({ width: 1593, height: 1053, fontScale: 2, largerText: true });
  expect(ordinary.sidebar).toBe(true);
  expect(enlarged.sidebar).toBe(false);
  expect(enlarged.layout.textScale).toBeGreaterThan(ordinary.layout.textScale);
  expect(enlarged.layout.shelfHeight - enlarged.layout.bookHeight)
    .toBeGreaterThan(ordinary.layout.shelfHeight - ordinary.layout.bookHeight);
});
