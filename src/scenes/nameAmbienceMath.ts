import type { SceneRect } from '@/layout/homeComposition';
import type { getNameBackgroundTransform } from '@/layout/nameComposition';

export {
  getFireflyLayout as getNameAmbienceLayout, maxFireflyCount as nameFireflyCount,
  sampleFirefly as sampleNameFirefly, type SceneFirefly as NameFirefly,
} from './fireflyMath';

export function nameCloudOffset(phase: number, offset: number, drift: number, enabled: boolean) {
  'worklet';
  return enabled ? Math.sin((phase + offset) * Math.PI * 2) * drift : 0;
}

/** Complete transparent cloud canvases fit inside these inspected clear sky
 * openings, away from the moon, castle towers, foreground trunk and door. */
export const nameCloudSky = { x: 315, y: 225, width: 335, height: 130 } as const;

/** Reserve the full drift envelope before scaling the cloud, rather than
 * clipping a large sprite to a sky polygon or the native form's measured band.
 * Narrow crops suppress it if a complete cloud cannot fit. */
export function getNameCloudLayout(sceneryWidth: number, bottom: number,
  plate: ReturnType<typeof getNameBackgroundTransform>) {
  const sky = nameCloudSky;
  const visible: SceneRect = { x: -plate.x / plate.scale, y: -plate.y / plate.scale,
    width: sceneryWidth / plate.scale, height: Math.max(0, bottom) / plate.scale };
  const left = Math.max(sky.x, visible.x);
  const right = Math.min(sky.x + sky.width, visible.x + visible.width);
  const top = Math.max(sky.y, visible.y);
  const lower = Math.min(sky.y + sky.height, visible.y + visible.height);
  const availableWidth = Math.max(0, right - left);
  const availableHeight = Math.max(0, lower - top);
  if (availableWidth < 120 || availableHeight < 36) return null;
  const width = Math.min(400, availableWidth * 0.8, availableHeight * 3);
  const height = width / 3; // Bundled cloud canvas is 2172 x 724.
  const drift = Math.min(32, (availableWidth - width) / 2);
  return { x: (left + right - width) / 2, y: (top + lower - height) / 2,
    width, height, drift };
}
