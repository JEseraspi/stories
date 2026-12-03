const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** Illustrated books occupy one landscape row. Short windows overflow vertically instead
 * of reducing type or making the native navigation targets smaller. */
export function getStoryLibraryGridLayout({ width, height, fontScale = 1, largerText = false }: {
  width: number; height: number; fontScale?: number; largerText?: boolean;
}) {
  const safeWidth = Math.max(1, width);
  const safeHeight = Math.max(1, height);
  const labelScale = largerText ? 1.16 : 1;
  const textScale = Math.max(1, fontScale) * labelScale;
  const padding = clamp(safeWidth * 0.065, 14, 112);
  const gap = clamp(safeWidth * 0.014, 10, 24);
  const foxHeight = safeWidth >= 1100 && safeHeight >= 550 ? clamp(safeHeight * 0.24, 144, 220) : 0;
  // A dedicated right lane keeps the larger companion clear of cards and paging targets.
  const contentPaddingRight = foxHeight > 0 ? Math.max(padding, foxHeight * 1.2 + 24) : padding;
  const cardWidth = Math.max(1, (safeWidth - padding - contentPaddingRight - gap * 2) / 3);
  const titleSize = clamp(safeWidth * 0.035, 28, 54);
  const headingHeight = Math.max(94, (titleSize * 1.25 + 21) * textScale + 34);
  const compact = safeHeight < 440;
  // On the shortest shelves, show each book's affordance before its cover.
  const actionsAboveCovers = safeHeight <= 310;
  const footerHeight = Math.max(compact ? 64 : 80, 46 * textScale + (compact ? 12 : 24));
  const headingInNavigation = compact && safeWidth >= 420 && textScale <= 1.35;
  const scrollHeading = !headingInNavigation && headingHeight + footerHeight > safeHeight * 0.48;
  const headerHeight = headingInNavigation ? 68 : scrollHeading ? (compact ? 66 : 78) : headingHeight;
  const scrolledHeadingHeight = compact ? (titleSize * 1.25 + 21) * textScale + 8 : headingHeight;
  // Keep a portrait-shaped book and readable native caption. The minimum book
  // height deliberately allows vertical scrolling in short landscape windows.
  const detailsHeight = (compact ? 88 : 132) * textScale;
  const availableCardHeight = safeHeight - headerHeight - footerHeight - 16;
  const bookWidth = Math.max(1, Math.min(cardWidth - 12, 340,
    Math.max(compact ? 80 : 240, availableCardHeight - detailsHeight) / 1.32));
  const artworkHeight = bookWidth * 1.32;
  const cardHeight = actionsAboveCovers ? 54 + 62 * textScale : artworkHeight + detailsHeight;
  const gridHeight = cardHeight;
  const contentHeight = Math.max(safeHeight - headerHeight - footerHeight,
    gridHeight + 16 + (scrollHeading ? scrolledHeadingHeight : 0));
  const panelWidth = Math.min(1280, safeWidth >= 1000 ? safeWidth * 0.8 : Math.max(1, safeWidth - 24));
  const panelHeight = Math.max(1, safeHeight >= 600 ? safeHeight * 0.72 : safeHeight - 24);
  return {
    columns: 3 as const, pageSize: 3 as const, width: safeWidth, height: safeHeight,
    padding, contentPaddingRight, gap, cardWidth, cardHeight, bookWidth, artworkHeight, headerHeight, footerHeight,
    gridHeight, contentHeight, titleSize, labelScale, textScale, panelWidth, panelHeight, scrollHeading, scrolledHeadingHeight, compact, headingInNavigation, actionsAboveCovers,
    fox: foxHeight > 0 ? { x: safeWidth - foxHeight * 1.2 - 8, y: safeHeight - foxHeight - 4,
      width: foxHeight * 1.2, height: foxHeight } : null,
  };
}
