import { expect, test } from '@jest/globals';

import { homeEnvironment } from '@/scenes/homeEnvironmentConfig';
import { homeWater, type PlatePoint } from '@/scenes/homeWaterConfig';

function inside([x, y]: PlatePoint, outline: readonly PlatePoint[]) {
  let contained = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const [ax, ay] = outline[i]!;
    const [bx, by] = outline[j]!;
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) contained = !contained;
  }
  return contained;
}

const stones = [[408, 609], [478, 634], [557, 632], [696, 685], [753, 749], [440, 805], [600, 849], [598, 730], [756, 690], [652, 694]] as const;

test('water clips exclude the inspected rock faces and shelves', () => {
  const outlines = [...homeWater.pools, ...homeWater.falls].map(region => region.outline);
  for (const [x, y] of stones) {
    for (const [dx, dy] of [[0, 0], [-6, 0], [6, 0], [0, -6], [0, 6]]) {
      expect(outlines.some(outline => inside([x + dx!, y + dy!], outline))).toBe(false);
    }
  }
});

test.each([
  ['wide', [[440, 560], [800, 790], [990, 835]]],
] as const)('%s pool masks retain the open-water effect anchors', (_variant, points) => {
  const pools = homeWater.pools;
  for (const point of points) expect(pools.some(pool => inside(point, pool.outline))).toBe(true);
});

// The sky clip is an SVG polygon in the same plate space as the cloud banks.
test.each([
  ['wide', [[718, 250], [670, 340], [780, 350], [160, 250]]],
] as const)('%s moving clouds exclude the castle and foreground tree anchors', (_variant, points) => {
  const coordinates = homeEnvironment.sky.match(/-?\d+/g)!.map(Number);
  const outline: PlatePoint[] = [];
  for (let i = 0; i < coordinates.length; i += 2) outline.push([coordinates[i]!, coordinates[i + 1]!]);
  for (const point of points) expect(inside(point, outline)).toBe(false);
});
