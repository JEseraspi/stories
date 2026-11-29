import type { ImageRequireSource } from 'react-native';

/** Literal registrations keep the first story entirely bundled/offline. */
export const bibiBellaAssets = {
  'bibi-bella.garden': require('@/assets/stories/bibi-bella/garden-plate.png'),
  'bibi-bella.bibi.idle': require('@/assets/stories/bibi-bella/bibi-idle.png'),
  'bibi-bella.bibi.poses': require('@/assets/stories/bibi-bella/bibi-poses.png'),
  'bibi-bella.bella.idle': require('@/assets/stories/bibi-bella/bella-idle.png'),
  'bibi-bella.bella.poses': require('@/assets/stories/bibi-bella/bella-poses.png'),
  'bibi-bella.leaf-cup': require('@/assets/stories/bibi-bella/leaf-cup.png'),
} as const satisfies Record<string, ImageRequireSource>;

export const bibiBellaGardenSize = { width: 1672, height: 940 } as const;

/** Runtime presentation allowlists: only the four authored compositions ship. */
export const bibiBellaCompositionIds = [
  'bibi-bella.daisy-garden', 'bibi-bella.dewdrop', 'bibi-bella.evening-path', 'bibi-bella.goodnight-promise',
] as const;

/** All choices have an expressive registered-pose response. See production.json
 * for literal action fidelity limits (sip/walking gait/lip kiss are not authored). */
export const bibiBellaReactionIds = [
  'bibi-bella.wave', 'bibi-bella.buzz', 'bibi-bella.share', 'bibi-bella.leaf-cup',
  'bibi-bella.walk', 'bibi-bella.flutter', 'bibi-bella.goodnight-wave', 'bibi-bella.kiss',
] as const;
