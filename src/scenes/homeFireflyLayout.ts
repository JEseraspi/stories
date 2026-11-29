import { getHomeComposition, type SceneRect } from '@/layout/homeComposition';

import { getFireflyLayout, type SceneFirefly } from './fireflyMath';

/** Normalized source-canvas bounds retain each companion's face through the
 * grounded breath and small owl lean, rather than excluding their whole sprite. */
export const homeFireflyFaces = {
  fox: { x: 0.53, y: 0.21, width: 0.4, height: 0.38 },
  owl: { x: 0.19, y: 0.15, width: 0.57, height: 0.5 },
} as const;

export type HomeFirefly = SceneFirefly;

/** Measured UI bounds leave the landscape scenery available.
 * The initial fallback stays conservative until native layout is measured. */
export function getHomeFireflyLayout(width: number, height: number,
  protectedAreas?: readonly SceneRect[], bottomInset = 0) {
  const composition = getHomeComposition(width, height, bottomInset);
  const controls = protectedAreas ?? [{ x: width * 0.54, y: 0, width: width * 0.46, height }];
  const faces = (['fox', 'owl'] as const).map(character => {
    const rect = composition[character];
    const face = homeFireflyFaces[character];
    return { x: rect.x + rect.width * face.x, y: rect.y + rect.height * face.y,
      width: rect.width * face.width, height: rect.height * face.height };
  });
  return getFireflyLayout({ sceneryWidth: composition.sceneryWidth, height,
    protectedAreas: [...controls, ...faces].map(area => ({
      x: area.x - 10, y: area.y - 10, width: area.width + 20, height: area.height + 20,
    })),
  });
}

/** Retain the inspection helper while both scenes use the shared renderer. */
export function getHomeFireflies(width: number, height: number) {
  return getHomeFireflyLayout(width, height).flies;
}
