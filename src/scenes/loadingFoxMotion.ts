/** Decorative running only: this clock never completes navigation or changes state. */
export const loadingFoxDuration = 900;
export const loadingFoxDesign = { width: 320, height: 210, baseline: 183 } as const;

export type LoadingFoxLeg = 'nearFront' | 'farFront' | 'nearHind' | 'farHind';

/** Angles are degrees; positions use the 320 × 210 design coordinate space. */
export function loadingFoxPose(phase: number, enabled: boolean) {
  'worklet';
  if (!enabled) return {
    x: 0, y: 0, rotation: 0, head: 0, tail: 0, shadow: 1,
    nearFront: { upper: -5, lower: 9 },
    farFront: { upper: 8, lower: -3 },
    nearHind: { upper: 6, lower: -10 },
    farHind: { upper: -12, lower: 12 },
  };

  const p = ((phase % 1) + 1) % 1;
  const stride = p * Math.PI * 2;
  const bounce = (1 - Math.cos(stride * 2)) * 2;
  const leg = (offset: number, front: boolean) => {
    'worklet';
    const swing = Math.sin(stride + offset);
    // Flex only on the recovery half of the stride. The other half reaches
    // toward the ground instead of rotating an entire rigid stick of a leg.
    const recovery = Math.max(0, Math.cos(stride + offset));
    return {
      upper: (front ? -3 : 7) + swing * (front ? 29 : 31),
      lower: (front ? 8 : -12) + recovery * (front ? 37 : -39),
    };
  };

  return {
    x: 0,
    y: -bounce,
    rotation: Math.sin(stride) * 1.2,
    head: Math.sin(stride - 0.4) * 1.8,
    tail: Math.sin(stride - 0.7) * 6,
    shadow: 1 - bounce * 0.025,
    nearFront: leg(0, true),
    farFront: leg(Math.PI, true),
    nearHind: leg(Math.PI * 0.8, false),
    farHind: leg(Math.PI * 1.8, false),
  };
}
