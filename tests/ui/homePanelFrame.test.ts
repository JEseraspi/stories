import { expect, test } from '@jest/globals';

import { getHomePanelContour, getHomePanelFrameLayout, getPanelFrameSweep, getPanelLeafRotation, panelFrameGeometry } from '@/scenes/homePanelFrameLayout';

const panelSizes = [258, 276, 346, 420].flatMap(width =>
  [180, 360, 620].map(height => [width, height] as const));

function panelFrame(width: number, height: number) {
  const layout = getHomePanelFrameLayout(width, height);
  if (layout === null) throw new Error(`Expected a frame for ${width}x${height}`);
  return layout;
}

type Point = { x: number; y: number };

/** Sample the renderer's SVG commands without loading native Skia in math tests. */
function sampleContour(path: string): Point[] {
  const tokens = path.match(/[A-Za-z]|[-+]?(?:\d*\.?\d+)(?:[eE][-+]?\d+)?/g) ?? [];
  const points: Point[] = [];
  let cursor = 0;
  let current = { x: 0, y: 0 };
  let start = current;
  const number = () => {
    const value = Number(tokens[cursor++]);
    if (!Number.isFinite(value)) throw new Error(`Invalid contour coordinate in ${path}`);
    return value;
  };
  const point = () => ({ x: number(), y: number() });
  const append = (next: Point) => {
    current = next;
    points.push(next);
  };
  while (cursor < tokens.length) {
    const command = tokens[cursor++];
    if (command === 'M') {
      start = point();
      append(start);
    } else if (command === 'H') {
      append({ x: number(), y: current.y });
    } else if (command === 'V') {
      append({ x: current.x, y: number() });
    } else if (command === 'C' || command === 'Q') {
      const controls = [current, ...Array.from({ length: command === 'C' ? 3 : 2 }, point)];
      for (let step = 1; step <= 12; step++) {
        const progress = step / 12;
        let hull = controls;
        while (hull.length > 1) {
          hull = hull.slice(1).map((next, index) => ({
            x: hull[index]!.x * (1 - progress) + next.x * progress,
            y: hull[index]!.y * (1 - progress) + next.y * progress,
          }));
        }
        append(hull[0]!);
      }
    } else if (command === 'Z') {
      append(start);
    } else {
      throw new Error(`Unsupported contour command ${command}`);
    }
  }
  return points;
}

test('invalid and degenerate panel sizes have no frame', () => {
  for (const [width, height] of [
    [0, 360], [258, 0], [-258, 360], [258, -360],
    [Number.NaN, 360], [258, Number.NaN],
    [Number.POSITIVE_INFINITY, 360], [258, Number.NEGATIVE_INFINITY],
    [1, 360], [258, 1], [1, 1],
    [panelFrameGeometry.minSize - 0.01, 360], [258, panelFrameGeometry.minSize - 0.01],
  ]) {
    expect(getHomePanelFrameLayout(width!, height!)).toBeNull();
  }
});

test.each(panelSizes)('wide frame corners stay mirrored and inside a %dx%d panel', (width, height) => {
  const layout = panelFrame(width, height);
  expect(layout.width).toBe(width);
  expect(layout.height).toBe(height);
  expect(layout.radius).toBeGreaterThan(0);
  expect(layout.radius).toBeLessThanOrEqual(Math.min(width, height) / 2);
  expect(layout.cornerScale).toBeGreaterThan(0);
  expect(layout.corners).toHaveLength(4);
  expect(layout.edgePath).not.toBeNull();
  expect(layout.innerPath).not.toBeNull();
  expect(layout.rimPath).not.toBeNull();

  for (const corner of layout.corners) {
    expect(Number.isFinite(corner.x)).toBe(true);
    expect(Number.isFinite(corner.y)).toBe(true);
    expect(corner.scaleX).not.toBe(0);
    expect(corner.scaleY).not.toBe(0);
    expect(Math.abs(corner.scaleX)).toBe(layout.cornerScale);
    expect(Math.abs(corner.scaleY)).toBe(layout.cornerScale);
    const horizontalMirror = layout.corners.find(other => other.scaleX === -corner.scaleX && other.scaleY === corner.scaleY);
    const verticalMirror = layout.corners.find(other => other.scaleX === corner.scaleX && other.scaleY === -corner.scaleY);
    expect(horizontalMirror).toBeDefined();
    expect(verticalMirror).toBeDefined();
    expect(corner.x + horizontalMirror!.x).toBeCloseTo(width);
    expect(corner.y).toBeCloseTo(horizontalMirror!.y);
    expect(corner.y + verticalMirror!.y).toBeCloseTo(height);
    expect(corner.x).toBeCloseTo(verticalMirror!.x);
  }
});

test('the minimum supported panel keeps its ornaments in bounds', () => {
  const layout = panelFrame(panelFrameGeometry.minSize, panelFrameGeometry.minSize);
  expect(layout.cornerScale).toBeGreaterThan(0);
  expect(layout.corners).toHaveLength(4);
});

test('corner strokes and star halos remain within every panel', () => {
  const { cornerLength, cornerBand, cornerStrokeAllowance, starHaloMultiplier } = panelFrameGeometry;
  const localExtremes = [[0, 0], [cornerLength, 0], [0, cornerLength], [cornerBand, cornerBand]] as const;
  for (const [width, height] of [...panelSizes, [panelFrameGeometry.minSize, panelFrameGeometry.minSize]]) {
    const layout = panelFrame(width!, height!);
    const stroke = cornerStrokeAllowance * layout.cornerScale;
    for (const corner of layout.corners) {
      for (const [localX, localY] of localExtremes) {
        const x = corner.x + localX * corner.scaleX;
        const y = corner.y + localY * corner.scaleY;
        expect(x - stroke).toBeGreaterThanOrEqual(0);
        expect(x + stroke).toBeLessThanOrEqual(width!);
        expect(y - stroke).toBeGreaterThanOrEqual(0);
        expect(y + stroke).toBeLessThanOrEqual(height!);
      }
    }
    expect(layout.stars.length).toBeGreaterThan(0);
    for (const star of layout.stars) {
      expect(star.radius).toBeGreaterThan(0);
      expect(star.radius).toBeLessThanOrEqual(2);
      expect(star.phase).toBeGreaterThanOrEqual(0);
      expect(star.phase).toBeLessThan(1);
      const halo = star.radius * starHaloMultiplier;
      expect(star.x - halo).toBeGreaterThanOrEqual(0);
      expect(star.x + halo).toBeLessThanOrEqual(width!);
      expect(star.y - halo).toBeGreaterThanOrEqual(0);
      expect(star.y + halo).toBeLessThanOrEqual(height!);
    }
  }
});

test('all three ornate frame layers stay bounded and mirror across the panel axes', () => {
  for (const [width, height] of [[96, 96], [258, 180], [420, 360], [640, 620]] as const) {
    const layout = panelFrame(width, height);
    for (const [path, inset] of [[layout.edgePath, 4], [layout.rimPath, 7], [layout.innerPath, 10]] as const) {
      expect(path).toMatch(/Z\s*$/);
      const points = sampleContour(path!);
      expect(points.length).toBeGreaterThan(20);
      expect(points.some(point => Math.abs(point.x - width / 2) < 0.000001 && Math.abs(point.y - inset) < 0.000001)).toBe(true);
      for (const point of points) {
        expect(point.x).toBeGreaterThanOrEqual(inset - 0.000001);
        expect(point.x).toBeLessThanOrEqual(width - inset + 0.000001);
        expect(point.y).toBeGreaterThanOrEqual(inset - 0.000001);
        expect(point.y).toBeLessThanOrEqual(height - inset + 0.000001);
        expect(points.some(mirror => Math.abs(point.x + mirror.x - width) < 0.000001
          && Math.abs(point.y - mirror.y) < 0.000001)).toBe(true);
        expect(points.some(mirror => Math.abs(point.y + mirror.y - height) < 0.000001
          && Math.abs(point.x - mirror.x) < 0.000001)).toBe(true);
      }
    }
  }
});

test('the frame silhouette has a raised center crest, sculpted shoulders, and an inward waist', () => {
  const layout = panelFrame(420, 620);
  const points = sampleContour(layout.edgePath!);
  const right = layout.width - panelFrameGeometry.inset;
  const crest = points.filter(point => point.y < panelFrameGeometry.inset + 1);
  expect(crest.length).toBeGreaterThan(0);
  expect(crest.every(point => Math.abs(point.x - layout.width / 2) < 20)).toBe(true);
  expect(points.some(point => point.x > layout.width / 2 && point.x < right - 10
    && point.y > 30 && point.y < 60)).toBe(true);
  expect(points.some(point => point.x > right - 1 && point.y > 70 && point.y < 150)).toBe(true);
  const waist = points.filter(point => point.x > layout.width / 2 && Math.abs(point.y - layout.height / 2) < 1);
  expect(waist.length).toBeGreaterThan(0);
  expect(waist.every(point => point.x < right - 4)).toBe(true);
});

test('the edge glint stays bounded and disappears at its loop seam', () => {
  expect(getPanelFrameSweep(0).opacity).toBe(0);
  expect(getPanelFrameSweep(1).opacity).toBe(0);
  expect(getPanelFrameSweep(0.5).opacity).toBeGreaterThan(0);

  let previous = getPanelFrameSweep(0);
  for (let step = 1; step <= 2000; step++) {
    const sweep = getPanelFrameSweep(step / 2000);
    for (const value of [sweep.start, sweep.end, sweep.opacity]) {
      expect(Number.isFinite(value)).toBe(true);
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(1);
    }
    expect(sweep.start).toBeLessThanOrEqual(sweep.end);
    expect(sweep.start).toBeGreaterThanOrEqual(previous.start);
    expect(sweep.end).toBeGreaterThanOrEqual(previous.end);
    expect(Math.abs(sweep.start - previous.start)).toBeLessThan(0.01);
    expect(Math.abs(sweep.end - previous.end)).toBeLessThan(0.01);
    expect(Math.abs(sweep.opacity - previous.opacity)).toBeLessThan(0.02);
    previous = sweep;
  }
});

test('reduced motion keeps every border leaf at its resting angle', () => {
  for (const phase of [0, 0.125, 0.25, 0.5, 0.75, 1]) {
    for (const offset of [0, 0.12, 0.23, 0.51, 0.98]) {
      expect(getPanelLeafRotation(phase, offset, false)).toBe(0);
    }
  }
});

test('leaf wind stays bounded and moves smoothly through the shared loop seam', () => {
  for (const offset of [0, 0.12, 0.23, 0.51, 0.98]) {
    let previous = getPanelLeafRotation(0, offset, true);
    let largestRotation = 0;
    for (let step = 0; step <= 1000; step++) {
      const rotation = getPanelLeafRotation(step / 1000, offset, true);
      expect(Number.isFinite(rotation)).toBe(true);
      expect(Math.abs(rotation)).toBeLessThanOrEqual(0.215 + Number.EPSILON);
      expect(Math.abs(rotation - previous)).toBeLessThan(0.004);
      largestRotation = Math.max(largestRotation, Math.abs(rotation));
      previous = rotation;
    }
    expect(largestRotation).toBeGreaterThan(0.15);
    expect(getPanelLeafRotation(0, offset, true)).toBeCloseTo(getPanelLeafRotation(1, offset, true), 10);

    const epsilon = 0.00001;
    const seam = getPanelLeafRotation(0, offset, true);
    const arrivingSpeed = (seam - getPanelLeafRotation(1 - epsilon, offset, true)) / epsilon;
    const departingSpeed = (getPanelLeafRotation(epsilon, offset, true) - seam) / epsilon;
    expect(arrivingSpeed).toBeCloseTo(departingSpeed, 3);
  }
});

test('leaf phase offsets produce visibly staggered wind', () => {
  const offsetPairs = [[0, 0.23], [0.12, 0.35], [0, 0.51]] as const;
  for (const [first, second] of offsetPairs) {
    let largestDifference = 0;
    for (let step = 0; step <= 100; step++) {
      const phase = step / 100;
      largestDifference = Math.max(largestDifference, Math.abs(
        getPanelLeafRotation(phase, first, true) - getPanelLeafRotation(phase, second, true),
      ));
    }
    expect(largestDifference).toBeGreaterThan(0.2);
  }
});

test('wind and resting leaf hulls stay inside their corner bands and measured panels', () => {
  // A Bezier curve stays within its control hull; include the frame's stroke allowance.
  const leafHull = [[0, 0], [-5, -1], [-8, -9], [-5, -15], [1, -14], [3, -6]] as const;
  const { cornerBand, cornerLength, cornerStrokeAllowance } = panelFrameGeometry;
  expect(cornerBand).toBe(40);
  for (const motionEnabled of [false, true]) {
    const cornerBounds = Array.from({ length: 4 }, (_, cornerIndex) => {
      const bounds = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
      for (const [leafIndex, position] of [52, 70, 88].entries()) {
        for (const horizontal of [false, true]) {
          const offset = cornerIndex * 0.17 + leafIndex * 0.12 + (horizontal ? 0.23 : 0);
          const flip = horizontal ? leafIndex % 2 !== 0 : leafIndex % 2 === 0;
          let minAcrossBand = Infinity;
          let maxAcrossBand = -Infinity;
          for (let step = 0; step <= 200; step++) {
            const angle = (horizontal ? Math.PI / 2 : 0) + getPanelLeafRotation(step / 200, offset, motionEnabled);
            for (const [controlX, controlY] of leafHull) {
              const flippedX = flip ? -controlX : controlX;
              const x = (horizontal ? position : 13) + flippedX * Math.cos(angle) - controlY * Math.sin(angle);
              const y = (horizontal ? 13 : position) + flippedX * Math.sin(angle) + controlY * Math.cos(angle);
              bounds.minX = Math.min(bounds.minX, x);
              bounds.minY = Math.min(bounds.minY, y);
              bounds.maxX = Math.max(bounds.maxX, x);
              bounds.maxY = Math.max(bounds.maxY, y);
              minAcrossBand = Math.min(minAcrossBand, horizontal ? y : x);
              maxAcrossBand = Math.max(maxAcrossBand, horizontal ? y : x);
            }
          }
          expect(minAcrossBand - cornerStrokeAllowance).toBeGreaterThanOrEqual(0);
          expect(maxAcrossBand + cornerStrokeAllowance).toBeLessThanOrEqual(cornerBand);
        }
      }
      expect(bounds.minX - cornerStrokeAllowance).toBeGreaterThanOrEqual(0);
      expect(bounds.minY - cornerStrokeAllowance).toBeGreaterThanOrEqual(0);
      expect(bounds.maxX + cornerStrokeAllowance).toBeLessThanOrEqual(cornerLength);
      expect(bounds.maxY + cornerStrokeAllowance).toBeLessThanOrEqual(cornerLength);
      return bounds;
    });

    {
      for (const [width, height] of [...panelSizes, [panelFrameGeometry.minSize, panelFrameGeometry.minSize]]) {
        const layout = panelFrame(width!, height!);
        const stroke = cornerStrokeAllowance * layout.cornerScale;
        for (const [cornerIndex, corner] of layout.corners.entries()) {
          const bounds = cornerBounds[cornerIndex]!;
          for (const localX of [bounds.minX, bounds.maxX]) {
            for (const localY of [bounds.minY, bounds.maxY]) {
              const x = corner.x + localX * corner.scaleX;
              const y = corner.y + localY * corner.scaleY;
              expect(x - stroke).toBeGreaterThanOrEqual(0);
              expect(x + stroke).toBeLessThanOrEqual(width!);
              expect(y - stroke).toBeGreaterThanOrEqual(0);
              expect(y + stroke).toBeLessThanOrEqual(height!);
            }
          }
        }
      }
    }
  }
});
