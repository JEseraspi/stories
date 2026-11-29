import type { SceneRect } from '@/layout/homeComposition';

import type { ShootingStarTrack } from './homeShootingStarConfig';
import { settingsRoomSourceRect, type SettingsRoomTransform } from './settingsRoomEffectsMath';

export type SettingsWindowSkyStar = {
  x: number; y: number; radius: number; haloRadius: number; phase: number;
};

function paintedStars(points: readonly (readonly [number, number, number])[]): SettingsWindowSkyStar[] {
  return points.map(([x, y, radius], index) => ({ x, y, radius,
    haloRadius: radius < 0.9 ? 3 : radius < 1.6 ? 5 : 8,
    phase: (index * 0.1732050808) % 1 }));
}

/** Source-pixel catalog of the painted blue/white sky pinpoints and larger
 * glints, inspected on the landscape plate. Indoor sparkles/lamps, moon edges,
 * foliage highlights and distant cottage windows are deliberately separate.
 * Rectangles describe clear sky, stopping before the moon, canopy and timber. */
export const settingsWindowSkyArtwork = {
  width: 1672, height: 941,
  stars: paintedStars([
    [1337, 5, 0.55], [1299, 7, 0.7], [1276, 10, 0.7], [1327, 17, 0.7],
    [1364, 18, 1.7], [1337, 20, 0.65], [1163, 23, 0.95], [1411, 23, 1.1],
    [1307, 24, 0.6], [1313, 24, 0.6], [1272, 27, 0.6], [1444, 35, 0.7],
    [1392, 37, 0.65], [1226, 88, 0.75], [1144, 91, 0.55], [1377, 93, 1.8],
    [1206, 97, 0.65], [1249, 104, 0.65], [1357, 106, 0.85], [1403, 106, 0.65],
    [1210, 117, 1.7], [1167, 121, 1], [1234, 126, 0.9], [1370, 135, 0.95],
    [1171, 140, 0.7], [1245, 146, 2], [1153, 154, 1], [1404, 155, 0.95],
    [1194, 158, 0.55], [1278, 163, 0.55], [1419, 162, 0.6], [1197, 164, 0.95],
    [1199, 184, 0.8],
  ]),
  shootingRegions: [
    { x: 1146, y: 87, width: 82, height: 102 },
    { x: 1246, y: 3, width: 168, height: 37 },
    { x: 1350, y: 84, width: 62, height: 45 },
  ],
} as const;

export type SettingsWindowSkyLayout = {
  stars: SettingsWindowSkyStar[]; tracks: ShootingStarTrack[]; guards: SceneRect[];
};

function intersect(a: SceneRect, b: SceneRect): SceneRect {
  const x = Math.max(a.x, b.x), y = Math.max(a.y, b.y);
  return { x, y, width: Math.max(0, Math.min(a.x + a.width, b.x + b.width) - x),
    height: Math.max(0, Math.min(a.y + a.height, b.y + b.height) - y) };
}

function contains(outer: SceneRect, inner: SceneRect) {
  return inner.x >= outer.x && inner.y >= outer.y
    && inner.x + inner.width <= outer.x + outer.width
    && inner.y + inner.height <= outer.y + outer.height;
}

function overlaps(a: SceneRect, b: SceneRect) {
  return a.x < b.x + b.width && a.x + a.width > b.x
    && a.y < b.y + b.height && a.y + a.height > b.y;
}

function exclude(rect: SceneRect, guard: SceneRect): SceneRect[] {
  const cut = intersect(rect, guard);
  if (cut.width === 0 || cut.height === 0) return [rect];
  return [
    { x: rect.x, y: rect.y, width: rect.width, height: cut.y - rect.y },
    { x: rect.x, y: cut.y + cut.height, width: rect.width,
      height: rect.y + rect.height - cut.y - cut.height },
    { x: rect.x, y: cut.y, width: cut.x - rect.x, height: cut.height },
    { x: cut.x + cut.width, y: cut.y,
      width: rect.x + rect.width - cut.x - cut.width, height: cut.height },
  ].filter(item => item.width >= 30 && item.height >= 23);
}

/** Every cataloged visible star is retained. Only actual cropping and native
 * controls can hide an accent; shooting paths use the remaining clear sky. */
export function getSettingsWindowSkyLayout({ width, height, transform, protectedAreas = [] }: {
  width: number; height: number; transform: SettingsRoomTransform;
  protectedAreas?: readonly SceneRect[];
}): SettingsWindowSkyLayout {
  const layout: SettingsWindowSkyLayout = { stars: [], tracks: [], guards: [] };
  if (!(width > 0 && height > 0 && transform.scale > 0)
    || ![width, height, transform.x, transform.y, transform.scale].every(Number.isFinite)) return layout;
  const artwork = settingsWindowSkyArtwork;
  const viewport = settingsRoomSourceRect({ x: 0, y: 0, width, height }, transform);
  for (const area of protectedAreas) layout.guards.push(settingsRoomSourceRect({
    x: area.x - 6, y: area.y - 6, width: area.width + 12, height: area.height + 12,
  }, transform));
  layout.stars = artwork.stars.filter(star => {
    const halo = { x: star.x - star.haloRadius, y: star.y - star.haloRadius,
      width: star.haloRadius * 2, height: star.haloRadius * 2 };
    return contains(viewport, halo) && !layout.guards.some(guard => overlaps(halo, guard));
  });
  let regions = artwork.shootingRegions.map(rect => intersect(rect, viewport));
  for (const guard of layout.guards) regions = regions.flatMap(rect => exclude(rect, guard));
  for (const rect of regions) {
    if (rect.width < 30 || rect.height < 23 || layout.tracks.length === 2) continue;
    // Shared ShootingStar draws a radius-seven head halo and radius-three
    // tail stroke. Reserve seven around BOTH endpoints and the complete tail.
    const margin = 7;
    const tailLength = Math.min(40, rect.width * 0.22);
    const travelX = rect.width - margin * 2 - tailLength;
    const travelY = Math.min(travelX * 0.32,
      (rect.height - margin * 2) / (1 + tailLength / travelX));
    if (travelX < 8 || travelY < 2) continue;
    const y = rect.y + margin + tailLength * travelY / travelX;
    layout.tracks.push({
      start: { x: rect.x + rect.width - margin - tailLength, y },
      end: { x: rect.x + margin, y: y + travelY }, tailLength,
      startsAt: layout.tracks.length === 0 ? 0.16 : 0.66, duration: 0.17,
    });
  }
  return layout;
}

/** Staggered four/eight-second twinkles over an eight-second UI clock. Integer
 * frequencies keep both value and velocity continuous across its loop seam. */
export function sampleSettingsWindowStar(phase: number, offset: number, motionEnabled: boolean) {
  'worklet';
  if (!motionEnabled) return 0.24;
  const cycles = offset < 0.5 ? 1 : 2;
  const wave = (1 - Math.cos((phase * cycles + offset) * Math.PI * 2)) / 2;
  return 0.08 + wave * wave * 0.78;
}
