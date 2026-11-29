import { getStoryMapLayout } from './storyMapLayout';

/** Landscape artwork coordinates and native control space remain independent.
 * Short windows scroll vertically rather than shrinking the reading controls. */
export function getStorybookComposition({ width, height, fontScale = 1, largerText = false }: {
  width: number; height: number; fontScale?: number; largerText?: boolean;
}) {
  const outer = 0;
  const mat = 0;
  const frameTop = 0;
  const sceneWidth = Math.max(1, width);
  const sceneHeight = Math.max(1, height);
  const sidebar = sceneWidth >= 960 && sceneHeight >= 560 && fontScale < 1.65;
  const shelfWidth = sidebar ? sceneWidth * 0.655 : sceneWidth;
  const panelWidth = sidebar ? sceneWidth * 0.345 : Math.min(520, sceneWidth - 24);
  const panelHeight = sidebar ? sceneHeight * 0.745 : Math.max(180, sceneHeight - 20);
  const shelfTop = sidebar ? sceneHeight * 0.225 : 92;
  const base = getStoryMapLayout({ width: shelfWidth, height: sceneHeight, fontScale, largerText });
  const padding = sidebar ? shelfWidth * 0.055 : 18;
  const gap = sidebar ? 12 : 18;
  const contentWidth = Math.max(1, shelfWidth - padding * 2);
  const bookWidth = sidebar ? Math.min(310, (contentWidth - gap * 2) / 3, sceneHeight * 0.405 / 1.32)
    : Math.max(100, Math.min(230, sceneHeight * 0.53 / 1.32));
  const tileWidth = sidebar ? (contentWidth - gap * 2) / 3 : Math.max(bookWidth + 12, fontScale > 1.5 ? 240 : 160);
  const bookHeight = bookWidth * 1.32;
  const shelfHeight = bookHeight + 116 * base.textScale;
  const layout = { ...base, padding, gap, contentWidth, shelfViewportWidth: shelfWidth,
    tileWidth, bookWidth, bookHeight, slotWidth: tileWidth + gap, shelfHeight,
    labelScale: (largerText ? 1.16 : 1) * (sidebar ? Math.max(1, bookWidth / 230) : 1) };
  const canvasHeight = Math.max(sceneHeight, shelfTop + shelfHeight + (sidebar ? 0 : 170));
  const foxHeight = sidebar ? Math.min(sceneHeight * 0.32, 300) : 150;
  const foxWidth = foxHeight * 1.2;
  return { outer, mat, frameTop, sceneWidth, sceneHeight, sidebar, shelfTop, panelWidth, panelHeight,
    panelTop: sidebar ? sceneHeight * 0.13 : 10, canvasHeight, layout,
    titleSize: sidebar ? Math.min(56, sceneWidth * 0.039) : 30,
    fox: { x: sidebar ? shelfWidth * 0.24 : sceneWidth * 0.12,
      y: canvasHeight - foxHeight - (sidebar ? 24 : 12), width: foxWidth, height: foxHeight } };
}
