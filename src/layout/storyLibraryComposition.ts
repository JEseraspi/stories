/** Source-pixel anchors inspected in story-library-reference-v3.png. */
export const storyLibrarySource = { width: 1536, height: 1024 } as const;

export type StoryLibraryLight = { id: string; x: number; y: number; radius: number; phase: number };

const lamps = [
  { id: 'lantern', x: 194, y: 184, radius: 67, phase: 0 },
  { id: 'hanging-star', x: 318, y: 86, radius: 43, phase: 0.8 },
  { id: 'left-star', x: 31, y: 508, radius: 58, phase: 1.6 },
  { id: 'window-star', x: 640, y: 110, radius: 43, phase: 2.1 },
  { id: 'right-star', x: 1398, y: 94, radius: 48, phase: 2.7 },
  { id: 'ivy-star', x: 840, y: 130, radius: 43, phase: 3.2 },
  { id: 'right-lantern', x: 1483, y: 636, radius: 61, phase: 3.8 },
  { id: 'book-star', x: 180, y: 774, radius: 64, phase: 4.5 },
] as const;

/** Identical to the centered resizeMode="cover" transform of the background Image. */
export function getStoryLibraryLights(width: number, height: number): StoryLibraryLight[] {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return [];
  const source = storyLibrarySource;
  const scale = Math.max(width / source.width, height / source.height);
  const offsetX = (width - source.width * scale) / 2;
  const offsetY = (height - source.height * scale) / 2;
  return lamps.map(lamp => ({
    id: lamp.id, x: offsetX + lamp.x * scale, y: offsetY + lamp.y * scale,
    radius: lamp.radius * scale, phase: lamp.phase,
  })).filter(lamp => lamp.x + lamp.radius > 0 && lamp.x - lamp.radius < width
    && lamp.y + lamp.radius > 0 && lamp.y - lamp.radius < height);
}

/** Eight-second breathing light, with a constant warm fallback at any clock value. */
export function sampleStoryLibraryGlow(cycle: number, phase: number, motionEnabled: boolean) {
  'worklet';
  const wave = motionEnabled ? Math.sin(cycle * Math.PI * 2 + phase) : 0;
  return { opacity: 0.58 + wave * 0.2, scale: 1 + wave * 0.08 };
}

