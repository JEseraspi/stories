/** Painted-source coordinates (1672 × 940), shared by Skia and image recovery.
 * These overlays animate light and reflections, not the flattened foliage. */
export const gardenLights = [
  { x: 140, y: 135, r: 88 }, { x: 411, y: 268, r: 65 },
  { x: 550, y: 340, r: 65 }, { x: 1481, y: 247, r: 68 },
] as const;
export const gardenFlies = [
  { x: 670, y: 440 }, { x: 770, y: 335 }, { x: 1310, y: 435 },
  { x: 1415, y: 560 }, { x: 865, y: 500 }, { x: 1180, y: 570 },
] as const;
export const gardenStars = [{ x: 785, y: 38 }, { x: 973, y: 25 }, { x: 1130, y: 61 }] as const;
export const gardenRipples = [
  { x: 955, y: 416, width: 22 }, { x: 1020, y: 449, width: 31 },
  { x: 1120, y: 480, width: 37 }, { x: 1190, y: 510, width: 31 },
] as const;

export function bibiBellaLighting(sceneId: string) {
  return sceneId === 'goodnight-promise' ? '#04172b70'
    : sceneId === 'evening-path' ? '#25214b45'
      : sceneId === 'dewdrop' ? '#092f3824' : '#ffd68a12';
}

export function gardenCamera(drift: number, enabled: boolean, width: number, height: number) {
  'worklet';
  const t = enabled && Number.isFinite(drift) ? drift * Math.PI * 2 : 0;
  return { x: enabled ? Math.sin(t) * width * 0.008 : 0,
    y: enabled ? (1 - Math.cos(t)) * height * 0.003 : 0 };
}

export function gardenLight(clock: number, enabled: boolean, index: number, sceneId: string) {
  'worklet';
  const base = sceneId === 'goodnight-promise' ? 0.55 : 0.8;
  return enabled ? base * (0.65 + 0.35 * Math.sin((clock + index * 0.19) * Math.PI * 2) ** 2) : base * 0.8;
}

export function gardenFly(clock: number, enabled: boolean, index: number, sceneId: string) {
  'worklet';
  const point = gardenFlies[index % gardenFlies.length]!;
  const t = (enabled && Number.isFinite(clock) ? clock : 0) * Math.PI * 2 + index * 1.7;
  const calm = sceneId === 'goodnight-promise' ? 0.4 : 1;
  return { x: point.x + (enabled ? Math.sin(t) * 32 * calm : 0),
    y: point.y + (enabled ? Math.cos(t * 2) * 15 * calm : 0),
    opacity: enabled ? 0.2 + 0.6 * (0.5 + Math.sin(t) * 0.5) : 0.4 };
}

export function gardenRipple(clock: number, enabled: boolean, index: number) {
  'worklet';
  const t = enabled && Number.isFinite(clock) ? (clock + index * 0.23) % 1 : 0.35;
  return { scale: 0.65 + t * 0.65, opacity: enabled ? Math.sin(t * Math.PI) * 0.48 : 0.2 };
}

export function bibiBellaProp(reaction: number, enabled: boolean, choice: string | undefined) {
  'worklet';
  const p = enabled && Number.isFinite(reaction) ? Math.max(0, Math.min(1, reaction)) : 1;
  const sip = choice === 'share-dewdrop' ? p : 0;
  return { dropScale: 1 - sip * 0.65, dropOpacity: 1 - sip * 0.3,
    cupY: choice === 'leaf-cup' ? (1 - p) * 22 : 0,
    cupOpacity: choice === 'leaf-cup' ? 0.4 + p * 0.6 : 0,
    kissX: p * 44, kissY: -Math.sin(p * Math.PI / 2) * 38,
    kissOpacity: choice === 'blow-kiss' ? (enabled ? Math.sin(p * Math.PI) : 0.6) : 0 };
}
