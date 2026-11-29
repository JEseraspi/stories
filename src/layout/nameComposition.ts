import type { SceneRect } from './homeComposition';

/** Composition name.treehouse. Artwork coordinates are source pixels;
 * all returned rectangles use the measured native scene's logical units. */
export const nameArtwork = { width: 1536, height: 1024 } as const;

/** Door PNG is 887x1774 with transparent left/right padding. Its metal hinge
 * axis is x124px, rather than the edge of the image canvas. */
export const nameDoorPivot = { x: 124 / 887, y: 0.5 } as const;
export const nameDoorArtwork = { x: 58, y: 160, width: 306, height: 612 } as const;

export function getNameBackgroundTransform(width: number, height: number) {
  const art = nameArtwork;
  // Keep the full vertical illustration and sky. The native form now overlays
  // the foreground deck, so it no longer forces a zoom into the valley.
  const scale = Math.max(width / art.width, height / art.height);
  const overflow = width - art.width * scale;
  // Retain the treehouse jamb and hinge when short-window content scrolls.
  const x = Math.max(overflow / 2, -28 * scale);
  return { x, y: (height - art.height * scale) / 2, scale,
    artWidth: art.width, artHeight: art.height };
}

export function mapNameArtworkRect(rect: SceneRect, transform: ReturnType<typeof getNameBackgroundTransform>) {
  return { x: transform.x + rect.x * transform.scale,
    y: transform.y + rect.y * transform.scale,
    width: rect.width * transform.scale, height: rect.height * transform.scale };
}

export function getNameComposition(width: number, height: number, _bottomInset = 0) {
  const sceneryWidth = width * 0.54;
  const plate = getNameBackgroundTransform(width, height);
  const baseline = Math.max(96, plate.y + 780 * plate.scale);
  const headerClearance = height < 600 ? 150 : 40;
  const foxSize = Math.max(48, Math.min(sceneryWidth * 0.79, 350,
    (baseline - headerClearance) / 0.92));
  const fox: SceneRect = {
    x: Math.max(6, sceneryWidth * 0.09),
    y: baseline - foxSize * 0.92,
    width: foxSize, height: foxSize,
  };
  // The shared fox frames have transparent margins. Protect the actual ears
  // and face rather than treating the complete square canvas as the face.
  const foxFace: SceneRect = {
    x: fox.x + fox.width * 0.5, y: fox.y + fox.height * 0.18,
    width: fox.width * 0.43, height: fox.height * 0.4,
  };
  const lampWidth = Math.min(66, sceneryWidth * 0.15);
  const lanterns = [
    { x: 8, y: -40, width: lampWidth, height: lampWidth * 1.9, phase: 0.1 },
    { x: sceneryWidth - lampWidth - 12, y: -50,
      width: lampWidth, height: lampWidth * 1.9, phase: 0.58 },
  ];
  return { sceneryWidth, baseline, fox, foxFace, lanterns };
}
