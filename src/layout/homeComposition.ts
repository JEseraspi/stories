export type SceneRect = { x: number; y: number; width: number; height: number };

/** Coordinates are logical units in the measured Home content, not the window. */
export function getHomeComposition(width: number, height: number, bottomInset = 0) {
  const sceneryWidth = width * 0.54;
  const foxSize = Math.min(sceneryWidth * 0.62, 340, height < 600 ? height * 0.5 : 340);
  const owlSize = foxSize * 0.76;
  const baseline = height - bottomInset - 12;
  const fox: SceneRect = {
    x: sceneryWidth * 0.035,
    y: baseline - foxSize * 0.92,
    width: foxSize,
    height: foxSize,
  };
  const owl: SceneRect = {
    x: sceneryWidth * 0.98 - owlSize,
    y: baseline - owlSize * 0.92,
    width: owlSize,
    height: owlSize,
  };
  return { fox, owl, sceneryWidth };
}

/** One cover transform for the valley and all valley-relative effect anchors. */
export function getValleyTransform(width: number, height: number) {
  const artWidth = 1536;
  const artHeight = 1024;
  const scale = Math.max(width / artWidth, height / artHeight);
  return {
    scale,
    x: (width - artWidth * scale) / 2,
    y: (height - artHeight * scale) / 2,
    artWidth,
    artHeight,
  };
}
