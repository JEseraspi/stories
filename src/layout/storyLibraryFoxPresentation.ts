/** Generated idle frames share one scale and a measured lower alpha edge. Bounds use
 * source pixels; alpha right/bottom are exclusive. The contact center is measured
 * from the solid paw pixels in the lowest eight rows of all six frames. */
export const storyLibraryFoxSprite = {
  width: 192, height: 208,
  alphaLeft: 5, alphaRight: 186, alphaTop: 5, alphaBottom: 203,
  contactCenterX: 130.03, contactRadius: 34,
} as const;

const fallbackSprite = {
  width: 1254, height: 1254,
  alphaLeft: 38, alphaRight: 1094, alphaTop: 59, alphaBottom: 1172,
  contactCenterX: 855, contactRadius: 235,
} as const;

export const storyLibraryFoxFrameDurations = [1700, 650, 650, 140, 650, 1410] as const;
export const storyLibraryFoxCycleDuration = 5200;

/** Only the artwork flips. Its measured silhouette and paws stay in the region. */
export function getStoryLibraryFoxGeometry(width: number, height: number, source: 'idle' | 'fallback' = 'idle') {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 4) return null;
  const sprite = source === 'fallback' ? fallbackSprite : storyLibraryFoxSprite;
  const groundY = height - 4;
  const alphaWidth = sprite.alphaRight - sprite.alphaLeft;
  const scale = Math.min(width / alphaWidth, groundY / (sprite.alphaBottom - sprite.alphaTop));
  const frameWidth = sprite.width * scale;
  const frameHeight = sprite.height * scale;
  const left = (width - alphaWidth * scale) / 2 - (sprite.width - sprite.alphaRight) * scale;
  const top = groundY - sprite.alphaBottom * scale;
  const contactCx = left + (sprite.width - sprite.contactCenterX) * scale;
  return {
    width: frameWidth, height: frameHeight, scale, left, top, groundY,
    shadow: {
      cx: width / 2, cy: groundY + 1,
      rx: Math.min(width * 0.47, frameWidth * 0.4),
      ry: Math.min(2.5, frameWidth * 0.012),
      contactCx,
      contactRx: Math.max(0, Math.min(sprite.contactRadius * scale, contactCx, width - contactCx)),
    },
  };
}

/** A brief authored blink has its own frame; disabled motion always selects open eyes. */
export function storyLibraryFoxFrameAt(phase: number, motionEnabled: boolean) {
  'worklet';
  if (!motionEnabled || !Number.isFinite(phase)) return 0;
  const elapsed = Math.round((((phase % 1) + 1) % 1) * storyLibraryFoxCycleDuration);
  let end = 0;
  for (let frame = 0; frame < storyLibraryFoxFrameDurations.length; frame++) {
    end += storyLibraryFoxFrameDurations[frame]!;
    if (elapsed < end) return frame;
  }
  return 0;
}
