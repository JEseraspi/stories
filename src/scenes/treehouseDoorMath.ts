import type { SceneRect } from '@/layout/homeComposition';
import { nameDoorPivot } from '@/layout/nameComposition';

type Point = { x: number; y: number };

/** The painted front is a plane, with a separate solid wooden rim. Perspective
 * projects it around the inspected metal hinge, rather than squashing the PNG. */
export const treehouseDoorGeometry = {
  openAngle: -64 * Math.PI / 180,
  perspectiveWidths: 5,
  thickness: 0.058,
  left: 0.129,
  right: 0.879,
  archCenterY: 0.251,
  bottom: 0.974,
} as const;

function clampProgress(progress: number) {
  'worklet';
  return Math.max(0, Math.min(1, progress));
}

export function projectTreehouseDoorPoint(rect: SceneRect, progress: number,
  point: Point, depth = 0): Point {
  'worklet';
  const angle = clampProgress(progress) * treehouseDoorGeometry.openAngle;
  const hingeX = rect.x + rect.width * nameDoorPivot.x;
  const hingeY = rect.y + rect.height * nameDoorPivot.y;
  const localX = point.x - hingeX;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const denominator = 1 + (localX * sin + depth * cos) /
    (rect.width * treehouseDoorGeometry.perspectiveWidths);
  return {
    x: hingeX + (localX * cos - depth * sin) / denominator,
    y: hingeY + (point.y - hingeY) / denominator,
  };
}

/** Row-major Skia homography; the denominator depends on distance from the
 * hinge, so the free edge changes height as it approaches the viewer. */
export function treehouseDoorMatrix(rect: SceneRect, progress: number): number[] {
  'worklet';
  const angle = clampProgress(progress) * treehouseDoorGeometry.openAngle;
  const cos = Math.cos(angle);
  const hingeX = rect.x + rect.width * nameDoorPivot.x;
  const hingeY = rect.y + rect.height * nameDoorPivot.y;
  const g = Math.sin(angle) / (rect.width * treehouseDoorGeometry.perspectiveWidths);
  return [cos + hingeX * g, 0, hingeX * (1 - cos) - hingeX * hingeX * g,
    hingeY * g, 1, -hingeY * hingeX * g,
    g, 0, 1 - hingeX * g];
}

function sourcePoint(rect: SceneRect, x: number, y: number): Point {
  'worklet';
  return { x: rect.x + rect.width * x, y: rect.y + rect.height * y };
}

function outline(rect: SceneRect): Point[] {
  'worklet';
  const points = [sourcePoint(rect, treehouseDoorGeometry.left, treehouseDoorGeometry.bottom)];
  // Samples follow the alpha silhouette's rounded crown, including its clear
  // canvas padding. The exact original illustration remains the visible face.
  for (let step = 0; step <= 28; step++) {
    const angle = Math.PI + step / 28 * Math.PI;
    points.push(sourcePoint(rect, 0.504 + 0.375 * Math.cos(angle),
      treehouseDoorGeometry.archCenterY + 0.228 * Math.sin(angle)));
  }
  points.push(sourcePoint(rect, treehouseDoorGeometry.right, treehouseDoorGeometry.bottom));
  return points;
}

function polygon(points: Point[]) {
  'worklet';
  return points.map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x} ${point.y}`).join(' ') + ' Z';
}

export function treehouseDoorOutline(rect: SceneRect, progress: number, depth = 0) {
  'worklet';
  return polygon(outline(rect).map(point => projectTreehouseDoorPoint(rect, progress, point, depth)));
}

export function treehouseDoorEdge(rect: SceneRect, progress: number) {
  'worklet';
  const depth = rect.width * treehouseDoorGeometry.thickness;
  const top = sourcePoint(rect, treehouseDoorGeometry.right, treehouseDoorGeometry.archCenterY);
  const bottom = sourcePoint(rect, treehouseDoorGeometry.right, treehouseDoorGeometry.bottom);
  return polygon([
    projectTreehouseDoorPoint(rect, progress, top),
    projectTreehouseDoorPoint(rect, progress, bottom),
    projectTreehouseDoorPoint(rect, progress, bottom, depth),
    projectTreehouseDoorPoint(rect, progress, top, depth),
  ]);
}
