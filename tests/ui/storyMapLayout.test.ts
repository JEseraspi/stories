import { expect, test } from '@jest/globals';

import { getStoryMapLayout } from '@/layout/storyMapLayout';

test.each([
  [568, 320, 0, 0], [812, 375, 0, 0], [667, 375, 0, 0], [844, 390, 44, 44],
  [740, 320, 0, 0], [1024, 768, 0, 0], [1366, 1024, 0, 0], [1920, 1080, 0, 0],
])('horizontal books fit a usable %i by %i viewport with %i / %i safe insets', (width, height, left, right) => {
  for (const fontScale of [1, 1.5, 2, 3]) {
    const availableWidth = width - left - right;
    const layout = getStoryMapLayout({ width: availableWidth, height, fontScale });
    expect(layout.shelfViewportWidth + layout.foxSideWidth).toBeCloseTo(availableWidth);
    expect(layout.contentWidth + layout.padding * 2).toBeCloseTo(layout.shelfViewportWidth);
    expect(layout.bookWidth).toBeGreaterThan(0);
    expect(layout.bookWidth).toBeLessThanOrEqual(layout.tileWidth);
    expect(layout.tileWidth).toBeLessThanOrEqual(layout.contentWidth);
    expect(layout.slotWidth).toBeCloseTo(layout.tileWidth + layout.gap);
    expect(layout.bookHeight).toBeCloseTo(layout.bookWidth * 1.32);
    expect(layout.shelfHeight).toBeGreaterThan(layout.bookHeight);
    expect(layout.backgroundFoxHeight).toBeGreaterThan(0);
  }
});

test('landscape phones reserve scenery beside a continuous, reachable bookshelf', () => {
  const layout = getStoryMapLayout({ width: 844, height: 390 });
  expect(layout.short).toBe(true);
  expect(layout.bookWidth).toBeGreaterThanOrEqual(80);
  expect(layout.foxSideWidth).toBeGreaterThan(0);
  expect(layout.slotWidth * 11).toBeGreaterThan(layout.shelfViewportWidth);
  const small = getStoryMapLayout({ width: 568, height: 320 });
  expect(small.short).toBe(true);
  expect(small.bookWidth).toBeGreaterThanOrEqual(64);
  expect(small.tileWidth + small.padding * 2).toBeLessThanOrEqual(small.shelfViewportWidth);
});

test('larger displays retain dimensional cover detail without stretching books indefinitely', () => {
  const layout = getStoryMapLayout({ width: 1366, height: 1024 });
  expect(layout.bookWidth).toBeGreaterThanOrEqual(240);
  expect(layout.bookWidth).toBeLessThanOrEqual(270);
  expect(getStoryMapLayout({ width: 2560, height: 1440 }).bookWidth).toBeLessThanOrEqual(270);
  expect(layout.sharedFooter).toBe(true);
});

test.each([[1308, 940, 282, 260], [1366, 768, 230.4, 208], [1920, 1080, 324, 260], [2560, 1440, 340, 260]])(
  'a %i by %i wide layout budgets one shared footer and a substantial background fox', (width, height, foxHeight, minimumCoverWidth) => {
    const layout = getStoryMapLayout({ width, height });
    expect(layout.sharedFooter).toBe(true);
    expect(layout.foxSideWidth).toBe(0);
    expect(layout.backgroundFoxHeight).toBeCloseTo(foxHeight);
    // A larger companion must not squeeze the covers into narrow thumbnails.
    expect(layout.bookWidth).toBeGreaterThanOrEqual(minimumCoverWidth);
  },
);

test.each([[900, 480], [844, 390], [740, 320]])('short %i by %i landscape windows reserve a separate fox region', (width, height) => {
  const layout = getStoryMapLayout({ width, height });
  expect(layout.short).toBe(true);
  expect(layout.sharedFooter).toBe(false);
  expect(layout.foxSideWidth).toBeGreaterThanOrEqual(140);
  expect(layout.shelfViewportWidth).toBeLessThan(width);
  expect(layout.bookHeight).toBeLessThan(getStoryMapLayout({ width }).bookHeight);
  expect(layout.shelfHeight).toBeLessThan(height);
});

test('large native text keeps a wide reading plaque while cover height adapts independently', () => {
  const ordinary = getStoryMapLayout({ width: 844, height: 390 });
  const enlarged = getStoryMapLayout({ width: 844, height: 390, fontScale: 2, largerText: true });
  expect(enlarged.tileWidth).toBeGreaterThan(ordinary.tileWidth);
  expect(enlarged.textScale).toBe(2 * 1.16);
  expect(enlarged.labelScale).toBe(1.16);
  expect(enlarged.shelfHeight - enlarged.bookHeight).toBeGreaterThan(ordinary.shelfHeight - ordinary.bookHeight);
  expect(ordinary.shelfHeight - ordinary.bookHeight).toBeCloseTo(96 + 12);
  expect(enlarged.shelfHeight - enlarged.bookHeight).toBeCloseTo(96 * enlarged.textScale + 24);
});

test('invalid or unmeasured viewports never produce nonfinite dimensions or a negative book', () => {
  for (const width of [0, -2, Number.NaN, Number.POSITIVE_INFINITY]) {
    const layout = getStoryMapLayout({ width, height: Number.NaN, fontScale: Number.NaN });
    expect(layout.bookWidth).toBe(0);
    expect(layout.contentWidth).toBe(0);
    for (const value of Object.values(layout)) {
      if (typeof value === 'number') expect(Number.isFinite(value) && value >= 0).toBe(true);
    }
  }
});
