import { Circle, Group, RadialGradient, vec } from '@shopify/react-native-skia';

import type { SceneRect } from '@/layout/homeComposition';

type Footprint = { x: number; y: number; rx: number; ry: number; opacity: number };

// Normalized to the actual 1254px sprite canvases, including transparent padding.
// The broad cast shadow joins the silhouette to the floor; tighter patches sit
// directly under the seated body and each grounded paw/talon cluster.
const footprints: Record<'fox' | 'owl' | 'name-fox', readonly Footprint[]> = {
  fox: [
    { x: 0.52, y: 0.94, rx: 0.46, ry: 0.036, opacity: 0.44 },
    { x: 0.65, y: 0.927, rx: 0.27, ry: 0.03, opacity: 0.48 },
    { x: 0.51, y: 0.925, rx: 0.085, ry: 0.018, opacity: 0.72 },
    { x: 0.67, y: 0.934, rx: 0.067, ry: 0.018, opacity: 0.82 },
    { x: 0.77, y: 0.925, rx: 0.067, ry: 0.018, opacity: 0.78 },
  ],
  owl: [
    { x: 0.52, y: 0.934, rx: 0.37, ry: 0.035, opacity: 0.44 },
    { x: 0.53, y: 0.915, rx: 0.29, ry: 0.028, opacity: 0.48 },
    { x: 0.37, y: 0.909, rx: 0.095, ry: 0.019, opacity: 0.78 },
    { x: 0.55, y: 0.922, rx: 0.092, ry: 0.019, opacity: 0.82 },
  ],
  'name-fox': [
    { x: 0.5, y: 0.944, rx: 0.46, ry: 0.036, opacity: 0.46 },
    { x: 0.63, y: 0.933, rx: 0.25, ry: 0.027, opacity: 0.5 },
    { x: 0.55, y: 0.932, rx: 0.085, ry: 0.018, opacity: 0.76 },
    { x: 0.7, y: 0.933, rx: 0.065, ry: 0.018, opacity: 0.86 },
    { x: 0.81, y: 0.931, rx: 0.066, ry: 0.018, opacity: 0.82 },
  ],
};

/** Draw behind the character, outside all breathing/lean/greeting transforms.
 * Elliptical gradients preserve painted floor detail without extra textures,
 * blur surfaces, animation clocks, or reduced-motion special cases. */
export function CharacterGroundShadow({ rect, character }: {
  rect: SceneRect; character: keyof typeof footprints;
}) {
  const colors = character === 'name-fox'
    ? ['#251006e6', '#25100688', '#25100600']
    : ['#050e1ae6', '#050e1a88', '#050e1a00'];

  return <Group transform={[{ translateX: rect.x }, { translateY: rect.y },
    { scaleX: rect.width }, { scaleY: rect.height }]}>
    {footprints[character].map((patch, index) => <Group key={index} opacity={patch.opacity}
      transform={[{ translateX: patch.x }, { translateY: patch.y },
        { scaleX: patch.rx }, { scaleY: patch.ry }]}>
      <Circle cx={0} cy={0} r={1}>
        <RadialGradient c={vec(0, 0)} r={1} colors={colors} positions={[0, 0.42, 1]} />
      </Circle>
    </Group>)}
  </Group>;
}
