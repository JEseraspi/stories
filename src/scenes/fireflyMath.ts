import type { SceneRect } from '@/layout/homeComposition';

/** Shared screen-space fireflies for the Name and Home scenery. */
export type SceneFirefly = {
  x: number;
  y: number;
  radiusX: number;
  radiusY: number;
  phase: number;
  depth: 'far' | 'middle' | 'near';
  radius: number;
  haloRadius: number;
  opacity: number;
  direction: number;
  bend: number;
  flutter: number;
  glowPhase: number;
};

/** Candidate cap; crowded cells are omitted instead of crowding nearby lights. */
export const maxFireflyCount = 64;

// Stable scatter avoids teleporting particles on input, measurement, or reflow.
function scatter(index: number, salt: number) {
  let seed = Math.imul(index + 1, 374761393) ^ Math.imul(salt + 1, 668265263);
  seed = Math.imul(seed ^ (seed >>> 13), 1274126177);
  return ((seed ^ (seed >>> 16)) >>> 0) / 4294967296;
}

const depthStyle = {
  far: { radius: 0.85, halo: 5, opacity: 0.48, driftX: 9, driftY: 7 },
  middle: { radius: 1.55, halo: 9, opacity: 0.7, driftX: 19, driftY: 15 },
  near: { radius: 2.65, halo: 16, opacity: 0.9, driftX: 34, driftY: 27 },
} as const;

/** Jittered cells scatter lights through the whole scene, including the tree
 * and sky beside the logo. Reserve each complete flight/halo envelope so no
 * phase can drift into live text, controls, lanterns, or the fox's face. */
export function getFireflyLayout({ sceneryWidth, height, protectedAreas = [] }: {
  sceneryWidth: number; height: number; protectedAreas?: readonly SceneRect[];
}) {
  const clip = { x: 0, y: 0, width: Math.max(0, sceneryWidth), height: Math.max(0, height) };
  const flies: SceneFirefly[] = [];
  if (clip.width < 80 || clip.height < 72) return { clip, flies };
  const columns = Math.min(8, Math.max(1, Math.floor(clip.width / 42)));
  const rows = Math.min(maxFireflyCount / 8, Math.max(1, Math.floor(clip.height / 70)));
  for (let index = 0; index < columns * rows; index++) {
    const row = Math.floor(index / columns);
    const column = index % columns;
    // Keep the canopy distant. Reserve close lights beside the upper scenery
    // and among foreground plants so a large menu cannot hide the entire layer.
    const closeForeground = row === rows - 1 && (column === 1 || column === 3);
    const nearby = closeForeground || (row === 1 && column === columns - 1)
      || (row > 1 && scatter(index, 23) < 0.24);
    const depth = row === 0 ? 'far'
      : nearby ? 'near'
      : (index + row) % 3 === 0 ? 'middle' : 'far';
    const style = depthStyle[depth];
    const variation = 0.85 + scatter(index, 0) * 0.3;
    const haloRadius = style.halo * variation;
    const radiusX = Math.min(style.driftX * variation, clip.width * (depth === 'near' ? 0.055 : 0.08));
    const radiusY = Math.min(style.driftY * variation, clip.height * 0.05);
    const insetX = haloRadius + radiusX;
    const insetY = haloRadius + radiusY;
    for (let attempt = 0; attempt < 16; attempt++) {
      const x = Math.max(insetX, Math.min(clip.width - insetX,
        (column + 0.12 + scatter(index, 1 + attempt * 2) * 0.76) * clip.width / columns));
      const y = Math.max(insetY, Math.min(clip.height - insetY,
        (row + 0.12 + scatter(index, 2 + attempt * 2) * 0.76) * clip.height / rows));
      if (protectedAreas.some(area => x + insetX > area.x && x - insetX < area.x + area.width
        && y + insetY > area.y && y - insetY < area.y + area.height)) continue;
      flies.push({ x, y, radiusX, radiusY, depth, haloRadius,
        radius: style.radius * variation, opacity: style.opacity,
        phase: scatter(index, 19), direction: index % 2 === 0 ? 1 : -1,
        bend: scatter(index, 20) * Math.PI * 2, flutter: 0.12 + scatter(index, 21) * 0.2,
        glowPhase: scatter(index, 22) * Math.PI * 2 });
      break;
    }
  }
  // Back-to-front drawing also keeps nearby halos from washing out tiny lights.
  const order = { far: 0, middle: 1, near: 2 };
  flies.sort((a, b) => order[a.depth] - order[b.depth]);
  return { clip, flies };
}

/** Independent curved drifts and soft pulses, periodic at the shared clock's
 * seam. Small distant paths imply slower motion without fractional loop jumps. */
export function sampleFirefly(fly: SceneFirefly, phase: number, motionEnabled: boolean) {
  'worklet';
  if (!motionEnabled) return { x: fly.x, y: fly.y, opacity: fly.opacity * 0.72 };
  const angle = (phase * fly.direction + fly.phase) * Math.PI * 2;
  const drift = angle + fly.flutter * Math.sin(angle + fly.bend);
  const pulse = (Math.sin(angle + fly.glowPhase) + 1) / 2;
  return {
    x: fly.x + (Math.sin(drift) * 0.78 + Math.sin(angle * 2 + fly.bend) * 0.22) * fly.radiusX,
    y: fly.y + (Math.cos(drift + fly.bend) * 0.68 + Math.sin(angle * 3 + fly.bend) * 0.32) * fly.radiusY,
    opacity: fly.opacity * (0.32 + pulse * pulse * 0.68),
  };
}

export type FireflyLayout = ReturnType<typeof getFireflyLayout>;
