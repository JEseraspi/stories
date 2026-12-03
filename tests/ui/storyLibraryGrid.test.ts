import { expect, test } from '@jest/globals';

import { getStoryLibraryGridLayout } from '@/layout/storyLibraryGrid';

test.each([[568, 320], [756, 369], [844, 390], [1024, 768], [1280, 720], [1366, 1024], [1920, 1080]])(
  'three books use one landscape row without horizontal overflow at %i by %i', (width, height) => {
    for (const fontScale of [1, 1.5, 2]) {
      const layout = getStoryLibraryGridLayout({ width, height, fontScale });
      expect(layout.columns).toBe(3);
      expect(layout.pageSize).toBe(3);
      expect(layout.cardWidth).toBeGreaterThan(0);
      expect(layout.cardWidth * 3 + layout.gap * 2 + layout.padding + layout.contentPaddingRight)
        .toBeLessThanOrEqual(width + 0.001);
      expect(layout.cardHeight).toBeGreaterThan(layout.artworkHeight);
      expect(layout.artworkHeight).toBeGreaterThan(0);
      expect(layout.bookWidth).toBeGreaterThan(0);
      expect(layout.bookWidth).toBeLessThanOrEqual(layout.cardWidth);
      expect(layout.artworkHeight).toBeGreaterThan(layout.bookWidth);
      expect(layout.gridHeight).toBe(layout.cardHeight);
      expect(layout.panelWidth).toBeGreaterThan(0);
      expect(layout.panelWidth).toBeLessThan(width);
      expect(layout.panelHeight).toBeGreaterThan(0);
      expect(layout.panelHeight).toBeLessThanOrEqual(height);
    }
  },
);

test.each([[1280, 720], [1366, 1024], [1920, 1080]])(
  'ordinary %i by %i landscape displays fit three dimensional books and navigation', (width, height) => {
    const layout = getStoryLibraryGridLayout({ width, height });
    expect(layout.contentHeight + layout.headerHeight + layout.footerHeight).toBeLessThanOrEqual(height + 0.001);
  },
);

test('short windows make room for vertical scrolling when text is enlarged', () => {
  const ordinary = getStoryLibraryGridLayout({ width: 844, height: 390 });
  const enlarged = getStoryLibraryGridLayout({ width: 844, height: 390, fontScale: 2, largerText: true });
  expect(ordinary.contentHeight + ordinary.headerHeight + ordinary.footerHeight).toBeLessThanOrEqual(390);
  expect(enlarged.contentHeight + enlarged.headerHeight + enlarged.footerHeight).toBeGreaterThan(390);
  expect(enlarged.cardHeight - enlarged.artworkHeight).toBeGreaterThan(ordinary.cardHeight - ordinary.artworkHeight);
  expect(enlarged.contentHeight).toBeGreaterThan(ordinary.contentHeight);
  expect(enlarged.labelScale).toBeGreaterThan(ordinary.labelScale);
  expect(enlarged.columns).toBe(3);
});

test.each([[1100, 550], [1280, 720], [1366, 1024], [1920, 1080]])(
  'the larger fox has a protected side lane at %i by %i, including enlarged text', (width, height) => {
    for (const fontScale of [1, 1.5, 2]) {
      const layout = getStoryLibraryGridLayout({ width, height, fontScale, largerText: fontScale > 1 });
      const fox = layout.fox!;
      expect(fox).not.toBeNull();
      expect(fox.height).toBeGreaterThanOrEqual(144);
      expect(fox.height).toBeLessThanOrEqual(220);
      expect(fox.y).toBeGreaterThanOrEqual(layout.headerHeight);
      expect(fox.x + fox.width).toBeLessThanOrEqual(width);
      expect(fox.y + fox.height).toBeLessThanOrEqual(height);
      const collectionRight = width - layout.contentPaddingRight;
      expect(collectionRight + 16).toBeLessThanOrEqual(fox.x);
      expect(layout.padding + layout.cardWidth * 3 + layout.gap * 2)
        .toBeCloseTo(collectionRight);
    }
  },
);

test('the fox is more than twice its previous normal footer height', () => {
  const layout = getStoryLibraryGridLayout({ width: 1280, height: 720 });
  expect(layout.fox!.height).toBeGreaterThan((layout.footerHeight - 8) * 2);
});

test.each([[844, 390], [1024, 768], [1280, 540]])(
  'short or narrow windows keep all horizontal space for books at %i by %i', (width, height) => {
    const layout = getStoryLibraryGridLayout({ width, height });
    expect(layout.fox).toBeNull();
    expect(layout.contentPaddingRight).toBe(layout.padding);
    expect(layout.padding * 2 + layout.cardWidth * 3 + layout.gap * 2).toBeCloseTo(width);
  },
);

test('small landscape shelves give more space to books while keeping paging targets reachable', () => {
  const phone = getStoryLibraryGridLayout({ width: 568, height: 320 });
  const taller = getStoryLibraryGridLayout({ width: 568, height: 480 });

  expect(phone.headingInNavigation).toBe(true);
  expect(phone.scrollHeading).toBe(false);
  expect(phone.headerHeight + phone.footerHeight).toBeLessThan(320 / 2);
  expect(phone.footerHeight).toBeGreaterThanOrEqual(56);
  expect(phone.artworkHeight).toBeLessThan(taller.artworkHeight);
});

test('the shortest landscape shelves show the action before the cover, without changing the book count', () => {
  const small = getStoryLibraryGridLayout({ width: 480, height: 270 });
  const roomier = getStoryLibraryGridLayout({ width: 568, height: 320 });
  expect(small.actionsAboveCovers).toBe(true);
  expect(roomier.actionsAboveCovers).toBe(false);
  expect(small.pageSize).toBe(3);
  expect(small.footerHeight).toBeGreaterThanOrEqual(56);
});
