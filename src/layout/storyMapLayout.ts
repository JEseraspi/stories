/** Width/height are the complete usable viewport after safe-area insets.
 * Card width is fixed for horizontal virtualization; native labels grow vertically. */
export function getStoryMapLayout({ width, height, fontScale = 1, largerText = false }: {
  width: number; height?: number; fontScale?: number; largerText?: boolean;
}) {
  const availableWidth = Number.isFinite(width) ? Math.max(0, width) : 0;
  const availableHeight = height !== undefined && Number.isFinite(height) && height > 0 ? height : undefined;
  const labelScale = largerText ? 1.16 : 1;
  const textScale = Math.max(1, Number.isFinite(fontScale) ? fontScale : 1) * labelScale;
  const short = availableHeight !== undefined && availableHeight < 600;
  const wide = availableWidth >= 760;
  const sharedFooter = !short;
  const padding = Math.min(availableWidth / 2, availableWidth < 600 ? 18 : 32);
  const foxSideWidth = short ? Math.min(210, availableWidth * 0.25) : 0;
  const shelfViewportWidth = Math.max(0, availableWidth - foxSideWidth);
  const gap = availableWidth < 600 ? 18 : 28;
  const contentWidth = Math.max(0, shelfViewportWidth - padding * 2);
  const estimatedColumns = textScale >= 1.8 || contentWidth < 280 ? 1 : availableWidth >= 1100 ? 4 : wide ? 3 : 2;
  const naturalTile = Math.max(0, (contentWidth - gap * (estimatedColumns - 1)) / estimatedColumns);
  const labelReserve = 96 * textScale;
  const backgroundFoxHeight = foxSideWidth > 0 ? Math.max(120, Math.min(210, foxSideWidth * 1.15))
    : sharedFooter ? availableHeight === undefined ? 280 : Math.min(340, Math.max(220, availableHeight * 0.3))
      : availableHeight !== undefined ? Math.min(240, Math.max(140, availableHeight * 0.22)) : 180;
  const heightLimit = availableHeight === undefined ? 356
    : Math.max(100, availableHeight - (short ? 76 : 154) - (sharedFooter ? 0 : 76) - labelReserve
      - (foxSideWidth > 0 ? 28 : backgroundFoxHeight + 12));
  const desiredWidth = textScale >= 1.8 ? Math.min(270, contentWidth - 8)
    : Math.min(270, Math.max(144, naturalTile - 4));
  const heightBasedWidth = short ? heightLimit / 1.32 : Math.max(130, heightLimit / 1.32);
  const bookWidth = Math.max(0, Math.min(desiredWidth, heightBasedWidth, contentWidth - 8));
  const bookHeight = bookWidth * 1.32;
  const tileWidth = Math.max(0, Math.min(contentWidth, Math.max(bookWidth + 8,
    textScale >= 1.8 ? Math.min(340, contentWidth) : Math.min(naturalTile, 300))));
  const slotWidth = tileWidth + gap;
  const shelfHeight = bookHeight + labelReserve + (textScale === 1 ? 12 : 24);
  return {
    short, sharedFooter, padding, contentWidth, shelfViewportWidth, foxSideWidth, backgroundFoxHeight,
    bookWidth, bookHeight, tileWidth, gap, slotWidth, shelfHeight, textScale, labelScale,
  };
}
