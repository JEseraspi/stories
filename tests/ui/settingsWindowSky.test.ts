import { expect, test } from '@jest/globals';

import type { SceneRect } from '@/layout/homeComposition';
import { getShootingStarFrame, type ShootingStarTrack } from '@/scenes/homeShootingStarConfig';
import {
  getSettingsWindowSkyLayout, sampleSettingsWindowStar, settingsWindowSkyArtwork,
} from '@/scenes/settingsWindowSkyMath';

function contains(outer: SceneRect, inner: SceneRect) {
  return inner.x >= outer.x - 1e-9 && inner.y >= outer.y - 1e-9
    && inner.x + inner.width <= outer.x + outer.width + 1e-9
    && inner.y + inner.height <= outer.y + outer.height + 1e-9;
}

function overlaps(a: SceneRect, b: SceneRect) {
  return a.x < b.x + b.width && a.x + a.width > b.x
    && a.y < b.y + b.height && a.y + a.height > b.y;
}

function trackEnvelope(track: ShootingStarTrack): SceneRect {
  const dx = track.end.x - track.start.x, dy = track.end.y - track.start.y;
  const distance = Math.hypot(dx, dy);
  const tailX = -dx / distance * track.tailLength, tailY = -dy / distance * track.tailLength;
  const xs = [track.start.x, track.end.x, track.start.x + tailX, track.end.x + tailX];
  const ys = [track.start.y, track.end.y, track.start.y + tailY, track.end.y + tailY];
  return { x: Math.min(...xs) - 7, y: Math.min(...ys) - 7,
    width: Math.max(...xs) - Math.min(...xs) + 14,
    height: Math.max(...ys) - Math.min(...ys) + 14 };
}

test('the full landscape artwork animates every cataloged painted star without a quota', () => {
  const artwork = settingsWindowSkyArtwork;
  const layout = getSettingsWindowSkyLayout({ width: artwork.width, height: artwork.height,
    transform: { x: 0, y: 0, scale: 1 } });
  expect(artwork.stars.length).toBeGreaterThan(30);
  expect(layout.stars).toEqual(artwork.stars);
  expect(new Set(layout.stars.map(star => `${star.x}:${star.y}`)).size).toBe(layout.stars.length);
  expect(layout.tracks).toHaveLength(2);
  for (const track of layout.tracks) {
    expect(artwork.shootingRegions.some(region => contains(region, trackEnvelope(track)))).toBe(true);
  }
});

test('the wide top window strip keeps actual painted stars when the lamp and room are cropped away', () => {
  const layout = getSettingsWindowSkyLayout({ width: 1672, height: 45,
    transform: { x: 0, y: 0, scale: 1 } });
  expect(layout.stars).toContainEqual(expect.objectContaining({ x: 1364, y: 18 }));
  expect(layout.stars.every(star => star.y + star.haloRadius <= 45)).toBe(true);
  expect(layout.stars.length).toBeGreaterThan(8);
  expect(layout.tracks).toHaveLength(1);
});

test.each([
  { width: 844, height: 390, transform: { x: 0, y: 0, scale: 0.5 },
    protectedAreas: [{ x: 40, y: 88, width: 340, height: 550 }, { x: 20, y: 16, width: 95, height: 56 }] },
  { width: 1280, height: 900, transform: { x: -159, y: 0, scale: 0.957 },
    protectedAreas: [{ x: 90, y: 100, width: 400, height: 650 }] },
  { width: 1024, height: 768, transform: { x: -92, y: 0, scale: 0.816 },
    protectedAreas: [{ x: 70, y: 100, width: 420, height: 650 }] },
])('cropping and control protection preserve complete visible sky effects at $width x $height', props => {
  const { transform } = props;
  const layout = getSettingsWindowSkyLayout(props);
  expect(layout.stars.length).toBeGreaterThan(0);
  expect(layout.tracks.length).toBeGreaterThan(0);
  const viewport = { x: -transform.x / transform.scale, y: -transform.y / transform.scale,
    width: props.width / transform.scale, height: props.height / transform.scale };
  for (const star of layout.stars) {
    const halo = { x: star.x - star.haloRadius, y: star.y - star.haloRadius,
      width: star.haloRadius * 2, height: star.haloRadius * 2 };
    expect(contains(viewport, halo)).toBe(true);
    expect(layout.guards.some(guard => overlaps(halo, guard))).toBe(false);
  }
  for (const track of layout.tracks) {
    const envelope = trackEnvelope(track);
    expect(contains(viewport, envelope)).toBe(true);
    expect(layout.guards.some(guard => overlaps(envelope, guard))).toBe(false);
  }
});

test('pending full-surface protection removes all sky work and a transformed guard includes its six-pixel gap', () => {
  const hidden = getSettingsWindowSkyLayout({ width: 1672, height: 941, transform: { x: 0, y: 0, scale: 1 },
    protectedAreas: [{ x: 0, y: 0, width: 1672, height: 941 }] });
  expect(hidden.stars).toEqual([]);
  expect(hidden.tracks).toEqual([]);
  const transformed = getSettingsWindowSkyLayout({ width: 844, height: 390, transform: { x: -50, y: -20, scale: 0.5 },
    protectedAreas: [{ x: 20, y: 30, width: 100, height: 200 }] });
  expect(transformed.guards).toEqual([{ x: 128, y: 88, width: 224, height: 424 }]);
});

test('shooting stars keep their head, complete tail and halo in clear sky throughout both flybys', () => {
  const artwork = settingsWindowSkyArtwork;
  const { tracks } = getSettingsWindowSkyLayout({ width: artwork.width, height: artwork.height,
    transform: { x: 0, y: 0, scale: 1 } });
  for (let step = 0; step <= 1000; step++) {
    const phase = step / 1000;
    let visible = 0;
    for (const track of tracks) {
      const frame = getShootingStarFrame(phase, track.startsAt, track.duration);
      if (frame.opacity > 0) visible++;
      const dx = track.end.x - track.start.x, dy = track.end.y - track.start.y;
      const distance = Math.hypot(dx, dy);
      const x = track.start.x + dx * frame.progress, y = track.start.y + dy * frame.progress;
      const tx = x - dx / distance * track.tailLength * frame.trailScale;
      const ty = y - dy / distance * track.tailLength * frame.trailScale;
      const head = { x: x - 7, y: y - 7, width: 14, height: 14 };
      const tail = { x: Math.min(x, tx) - 3, y: Math.min(y, ty) - 3,
        width: Math.abs(x - tx) + 6, height: Math.abs(y - ty) + 6 };
      expect(artwork.shootingRegions.some(region => contains(region, head) && contains(region, tail))).toBe(true);
    }
    expect(visible).toBeLessThanOrEqual(1);
  }
  for (const track of tracks) for (const phase of [0, 1]) {
    expect(getShootingStarFrame(phase, track.startsAt, track.duration).opacity).toBe(0);
  }
});

test('twinkles are bounded, asynchronous, smooth at their loop seam and constant with motion off', () => {
  for (const offset of [0, 0.173, 0.346, 0.519, 0.692, 0.865]) {
    expect(sampleSettingsWindowStar(0, offset, true)).toBeCloseTo(sampleSettingsWindowStar(1, offset, true), 12);
    const slopes = [0, 1].map(phase => (sampleSettingsWindowStar(phase + 0.00001, offset, true)
      - sampleSettingsWindowStar(phase - 0.00001, offset, true)) / 0.00002);
    expect(slopes[0]).toBeCloseTo(slopes[1]!, 8);
    for (let step = 0; step <= 1000; step++) {
      const phase = step / 1000;
      const opacity = sampleSettingsWindowStar(phase, offset, true);
      expect(opacity).toBeGreaterThanOrEqual(0.08);
      expect(opacity).toBeLessThanOrEqual(0.86 + 1e-12);
      expect(Math.abs(opacity - sampleSettingsWindowStar(phase + 0.001, offset, true))).toBeLessThan(0.01);
      expect(sampleSettingsWindowStar(phase, offset, false)).toBe(0.24);
    }
  }
  const phases = settingsWindowSkyArtwork.stars.map(star => sampleSettingsWindowStar(0.2, star.phase, true));
  expect(Math.max(...phases) - Math.min(...phases)).toBeGreaterThan(0.5);
});
