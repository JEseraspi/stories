import type { SceneRect } from '@/layout/homeComposition';
import { mapNameArtworkRect, type getNameBackgroundTransform } from '@/layout/nameComposition';

import type { ShootingStarTrack } from './homeShootingStarConfig';

type Plate = ReturnType<typeof getNameBackgroundTransform>;
export type NameSkyStar = { x: number; y: number; radius: number; phase: number };
export const nameSkyHalo = 7;

/** Inspected clear/clouded sky, in source pixels. These rectangles stay inside
 * the tree arch and clear of the painted moon, castle, and foreground canopy. */
export const nameSkyArtwork = { x: 450, y: 58, width: 205, height: 222 } as const;

function intersect(a: SceneRect, b: SceneRect): SceneRect {
  const x = Math.max(a.x, b.x);
  const y = Math.max(a.y, b.y);
  return { x, y, width: Math.max(0, Math.min(a.x + a.width, b.x + b.width) - x),
    height: Math.max(0, Math.min(a.y + a.height, b.y + b.height) - y) };
}

function exclude(rect: SceneRect, protectedRect: SceneRect): SceneRect[] {
  const cut = intersect(rect, protectedRect);
  if (cut.width === 0 || cut.height === 0) return [rect];
  return [
    { x: rect.x, y: rect.y, width: rect.width, height: cut.y - rect.y },
    { x: rect.x, y: cut.y + cut.height, width: rect.width,
      height: rect.y + rect.height - cut.y - cut.height },
    { x: rect.x, y: cut.y, width: cut.x - rect.x, height: cut.height },
    { x: cut.x + cut.width, y: cut.y, width: rect.x + rect.width - cut.x - cut.width, height: cut.height },
  ].filter(item => item.width >= 36 && item.height >= 24);
}

/** Screen-space sky windows exclude the native moon/heading, lanterns and form.
 * A heavily cropped or crowded layout simply has fewer celestial accents. */
export function getNameSkyLayout({ width, height, sceneryWidth, sceneryTop, baseline, plate, protectedBrand }: {
  width: number; height: number; sceneryWidth: number; sceneryTop: number; baseline: number;
  plate: Plate; protectedBrand?: SceneRect;
}) {
  const sky = mapNameArtworkRect(nameSkyArtwork, plate);
  const headerCenter = width * 0.52 / 2;
  const lanternLeft = sceneryWidth - Math.min(66, sceneryWidth * 0.15) - 12;
  const brand = protectedBrand ?? { x: headerCenter - 105, y: 14, width: 210, height: sceneryTop - 26 };
  const protectedAreas = [
    { x: brand.x - 10, y: brand.y - 10, width: brand.width + 20, height: brand.height + 20 },
    { x: 0, y: 0, width: Math.min(66, sceneryWidth * 0.15) + 20, height: 100 },
    { x: lanternLeft - 10, y: 0, width: sceneryWidth - lanternLeft + 10, height: 100 },
  ];
  let regions = [intersect(sky, { x: 0, y: 0, width: sceneryWidth,
    height: Math.max(0, Math.min(height, baseline - 200)) })];
  for (const area of protectedAreas) regions = regions.flatMap(rect => exclude(rect, area));
  regions = regions.filter(rect => rect.width >= 36 && rect.height >= 24).slice(0, 3);
  const stars: NameSkyStar[] = [];
  const tracks: ShootingStarTrack[] = [];
  const anchors = [[0.12, 0.25], [0.49, 0.72], [0.87, 0.32], [0.67, 0.12], [0.27, 0.88]] as const;
  for (const [index, rect] of regions.entries()) {
    for (const [i, [x, y]] of anchors.entries()) {
      stars.push({ x: rect.x + nameSkyHalo + x * (rect.width - nameSkyHalo * 2),
        y: rect.y + nameSkyHalo + y * (rect.height - nameSkyHalo * 2),
        radius: i % 2 === 0 ? 1.65 : 1.15, phase: i * 0.193 + index * 0.31 });
    }
    if (rect.width < 56 || rect.height < 28) continue;
    const tailLength = Math.min(32, rect.width * 0.22);
    const travelX = rect.width - 16 - tailLength;
    const travelY = Math.min(travelX * 0.3, (rect.height - 16) / (1 + tailLength / travelX));
    tracks.push({
      start: { x: rect.x + rect.width - 8 - tailLength,
        y: rect.y + 8 + tailLength * travelY / travelX },
      end: { x: rect.x + 8, y: rect.y + 8 + tailLength * travelY / travelX + travelY },
      tailLength, startsAt: index === 0 ? 0.12 : 0.62, duration: 0.18,
    });
  }
  return { regions, stars, tracks };
}

/** Two smooth, staggered blinks per eight-second accent clock. */
export function nameStarGlow(phase: number, offset: number, motionEnabled: boolean) {
  'worklet';
  if (!motionEnabled) return 0.44;
  const wave = (Math.sin((phase * 2 + offset) * Math.PI * 2) + 1) / 2;
  return 0.1 + wave * wave * 0.9;
}
