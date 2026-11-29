import { expect, test } from '@jest/globals';

import { nameDoorArtwork, nameDoorPivot } from '@/layout/nameComposition';
import {
  projectTreehouseDoorPoint, treehouseDoorGeometry, treehouseDoorMatrix,
} from '@/scenes/treehouseDoorMath';

test.each([nameDoorArtwork])('closed door projection preserves the supplied artwork', rect => {
  for (const point of [{ x: rect.x, y: rect.y },
    { x: rect.x + rect.width, y: rect.y + rect.height }]) {
    expect(projectTreehouseDoorPoint(rect, 0, point)).toEqual(point);
  }
  const identity = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  treehouseDoorMatrix(rect, 0).forEach((value, index) => expect(value).toBeCloseTo(identity[index]!));
});

test.each([nameDoorArtwork])('the entire metal hinge stays fixed throughout the swing', rect => {
  const hingeX = rect.x + rect.width * nameDoorPivot.x;
  for (let step = 0; step <= 100; step++) {
    for (const y of [rect.y, rect.y + rect.height * 0.25, rect.y + rect.height]) {
      expect(projectTreehouseDoorPoint(rect, step / 100, { x: hingeX, y })).toEqual({ x: hingeX, y });
    }
  }
});

test('the opened free edge changes perspective and retains a visible solid thickness', () => {
  const rect = nameDoorArtwork;
  const edgeX = rect.x + rect.width * treehouseDoorGeometry.right;
  const point = { x: edgeX, y: rect.y + rect.height * 0.9 };
  const front = projectTreehouseDoorPoint(rect, 1, point);
  const back = projectTreehouseDoorPoint(rect, 1, point,
    rect.width * treehouseDoorGeometry.thickness);
  expect(back.x - front.x).toBeGreaterThan(14);
  expect(front.y).toBeGreaterThan(point.y);
  const hingeX = rect.x + rect.width * nameDoorPivot.x;
  expect(front.x - hingeX).toBeGreaterThan((edgeX - hingeX) * 0.48);
  expect(front.x - hingeX).toBeLessThan((edgeX - hingeX) * 0.65);
});

test('the drawing homography agrees with physical point projection through the full swing', () => {
  const rect = nameDoorArtwork;
  for (let step = 0; step <= 100; step++) {
    const matrix = treehouseDoorMatrix(rect, step / 100);
    for (const point of [{ x: rect.x + rect.width * 0.13, y: rect.y + rect.height * 0.26 },
      { x: rect.x + rect.width * 0.88, y: rect.y + rect.height * 0.97 }]) {
      const expected = projectTreehouseDoorPoint(rect, step / 100, point);
      const denominator = matrix[6]! * point.x + matrix[7]! * point.y + matrix[8]!;
      expect(denominator).toBeGreaterThan(0.8);
      expect((matrix[0]! * point.x + matrix[1]! * point.y + matrix[2]!) / denominator)
        .toBeCloseTo(expected.x);
      expect((matrix[3]! * point.x + matrix[4]! * point.y + matrix[5]!) / denominator)
        .toBeCloseTo(expected.y);
    }
  }
  expect(treehouseDoorMatrix(rect, -1)).toEqual(treehouseDoorMatrix(rect, 0));
  expect(treehouseDoorMatrix(rect, 2)).toEqual(treehouseDoorMatrix(rect, 1));
});
