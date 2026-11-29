import type { SceneRect } from '@/layout/homeComposition';

import type { FireflyLayout, SceneFirefly } from './fireflyMath';

export type SettingsRoomTransform = { x: number; y: number; scale: number };

/** Pixel anchors measured on the bundled landscape plate.
 * Glass bounds deliberately stop before curtains, timber, the sill and owl. */
export const settingsRoomEffectArtwork = {
  width: 1672, height: 941,
  lamp: { x: 948, y: 738, radius: 140 },
  panes: [
    { x: 879, y: 86, width: 211, height: 303 },
    { x: 1145, y: 86, width: 327, height: 304 },
    { x: 879, y: 442, width: 211, height: 176 },
    { x: 1145, y: 442, width: 327, height: 63 },
  ],
  fliesPerPane: 3,
} as const;

function overlaps(a: SceneRect, b: SceneRect) {
  return a.x + a.width > b.x && a.x < b.x + b.width
    && a.y + a.height > b.y && a.y < b.y + b.height;
}

function contains(outer: SceneRect, inner: SceneRect) {
  return inner.x >= outer.x && inner.y >= outer.y
    && inner.x + inner.width <= outer.x + outer.width
    && inner.y + inner.height <= outer.y + outer.height;
}

/** Convert native layout bounds back through the exact image-cover transform. */
export function settingsRoomSourceRect(rect: SceneRect, transform: SettingsRoomTransform): SceneRect {
  return { x: (rect.x - transform.x) / transform.scale,
    y: (rect.y - transform.y) / transform.scale,
    width: rect.width / transform.scale, height: rect.height / transform.scale };
}

/** Includes every curved drift and the complete fading halo, at every phase. */
export function settingsFireflyEnvelope(fly: SceneFirefly): SceneRect {
  return { x: fly.x - fly.radiusX - fly.haloRadius,
    y: fly.y - fly.radiusY - fly.haloRadius,
    width: 2 * (fly.radiusX + fly.haloRadius),
    height: 2 * (fly.radiusY + fly.haloRadius) };
}

/** A single eight-second ambient clock supplies two gentle four-second breaths.
 * Radius/position remain fixed: only light intensity changes over painted art. */
export function sampleSettingsLamp(phase: number, motionEnabled: boolean, breathsPerLoop = 2) {
  'worklet';
  if (!motionEnabled) return 0.2;
  return 0.1 + (1 - Math.cos(phase * Math.PI * 2 * breathsPerLoop)) * 0.39;
}

export function getSettingsRoomEffectsLayout({ width, height, transform, protectedAreas = [] }: {
  width: number; height: number; transform: SettingsRoomTransform;
  protectedAreas?: readonly SceneRect[];
}) {
  const artwork = settingsRoomEffectArtwork;
  const panes: FireflyLayout[] = [];
  const guards: SceneRect[] = [];
  const empty = { lamp: artwork.lamp, lampVisible: false, panes, guards };
  if (!(width > 0 && height > 0 && transform.scale > 0)
    || ![width, height, transform.x, transform.y, transform.scale].every(Number.isFinite)) return empty;
  const viewport = settingsRoomSourceRect({ x: 0, y: 0, width, height }, transform);
  // A quiet gap also protects outlines/focus rings beyond the measured controls.
  for (const area of protectedAreas) guards.push(settingsRoomSourceRect({
    x: area.x - 6, y: area.y - 6, width: area.width + 12, height: area.height + 12,
  }, transform));
  const lampBounds = { x: artwork.lamp.x - artwork.lamp.radius,
    y: artwork.lamp.y - artwork.lamp.radius,
    width: artwork.lamp.radius * 2, height: artwork.lamp.radius * 2 };
  const visibleLampX = Math.max(viewport.x, lampBounds.x);
  const visibleLampY = Math.max(viewport.y, lampBounds.y);
  const visibleLampBounds = { x: visibleLampX, y: visibleLampY,
    width: Math.min(viewport.x + viewport.width, lampBounds.x + lampBounds.width) - visibleLampX,
    height: Math.min(viewport.y + viewport.height, lampBounds.y + lampBounds.height) - visibleLampY };
  // A broad bloom can extend beyond the viewport. Hidden light outside the
  // screen must not keep its clock alive when a guard covers all visible light.
  const lampVisible = visibleLampBounds.width > 0 && visibleLampBounds.height > 0
    && !guards.some(area => contains(area, visibleLampBounds));
  for (const [paneIndex, clip] of artwork.panes.entries()) {
    const flies: SceneFirefly[] = [];
    for (let slot = 0; slot < artwork.fliesPerPane; slot++) {
      const index = paneIndex * artwork.fliesPerPane + slot;
      const radiusX = 8 + index % 3;
      const radiusY = Math.min(10 + index % 4, clip.height * 0.13);
      const haloRadius = 6.5 + index % 2;
      const insetX = radiusX + haloRadius;
      const insetY = radiusY + haloRadius;
      if (clip.width <= insetX * 2 || clip.height <= insetY * 2) continue;
      // Stable alternate positions find exposed glass beside the native card.
      // Never shrink a flight/halo or move it onto indoor scenery to fill a quota.
      for (let attempt = 0; attempt < 18; attempt++) {
        const u = (0.21 + slot * 0.37 + paneIndex * 0.13 + attempt * 0.61803398875) % 1;
        const v = (0.19 + slot * 0.43 + paneIndex * 0.17 + attempt * 0.38196601125) % 1;
        const fly: SceneFirefly = {
          x: clip.x + insetX + u * (clip.width - insetX * 2),
          y: clip.y + insetY + v * (clip.height - insetY * 2),
          radiusX, radiusY, haloRadius, radius: 1.35 + (index % 3) * 0.15,
          opacity: 0.62 + (index % 2) * 0.08,
          phase: (index + 0.31) / 13, depth: 'middle',
          direction: index % 2 === 0 ? 1 : -1, bend: index * 1.71,
          flutter: 0.17 + (index % 3) * 0.04, glowPhase: index * 2.31,
        };
        const envelope = settingsFireflyEnvelope(fly);
        if (!contains(viewport, envelope) || guards.some(area => overlaps(area, envelope))) continue;
        if (flies.some(other => Math.hypot(other.x - fly.x, other.y - fly.y) < 28)) continue;
        flies.push(fly);
        break;
      }
    }
    panes.push({ clip, flies });
  }
  return { lamp: artwork.lamp, lampVisible, panes, guards };
}
