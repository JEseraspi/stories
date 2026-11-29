import { expect, test } from '@jest/globals';

import { getShootingStarFrame, getShootingStarLayout } from '@/scenes/homeShootingStarConfig';

test('shooting stars have separate flyby windows with a quiet gap and an invisible loop seam', () => {
  const { tracks } = getShootingStarLayout(1280, 900);
  for (let step = 0; step <= 1000; step++) {
    const frames = tracks.map(track => getShootingStarFrame(step / 1000, track.startsAt, track.duration));
    expect(frames.filter(frame => frame.opacity > 0).length).toBeLessThanOrEqual(1);
    for (const frame of frames) {
      expect(frame.opacity).toBeGreaterThanOrEqual(0);
      expect(frame.opacity).toBeLessThanOrEqual(0.92);
    }
  }
  for (const track of tracks) {
    expect(getShootingStarFrame(0, track.startsAt, track.duration).opacity).toBe(0);
    expect(getShootingStarFrame(1, track.startsAt, track.duration).opacity).toBe(0);
    expect(getShootingStarFrame(track.startsAt + track.duration / 2, track.startsAt, track.duration).opacity).toBeCloseTo(0.92);
  }
});

test('shooting-star heads move forward and fade smoothly without a flash at entry or exit', () => {
  const track = getShootingStarLayout(844, 390).tracks[0]!;
  let previous = getShootingStarFrame(0, track.startsAt, track.duration);
  for (let step = 1; step <= 2000; step++) {
    const frame = getShootingStarFrame(step / 2000, track.startsAt, track.duration);
    expect(frame.progress).toBeGreaterThanOrEqual(previous.progress);
    expect(Math.abs(frame.opacity - previous.opacity)).toBeLessThan(0.03);
    expect(frame.trailScale).toBeGreaterThanOrEqual(0.45);
    expect(frame.trailScale).toBeLessThanOrEqual(1);
    previous = frame;
  }
});

test.each([[720, 320], [844, 390], [1024, 768], [600, 360], [900, 480], [1280, 900]])(
  'shooting-star paths stay in the upper scenery at %dx%d', (width, height) => {
    const { clip, tracks } = getShootingStarLayout(width, height);
    expect(clip.height).toBeLessThanOrEqual(height * 0.19);
    for (const track of tracks) {
      expect(track.end.x).toBeLessThan(track.start.x);
      expect(track.end.y).toBeGreaterThan(track.start.y);
      for (const point of [track.start, track.end]) {
        expect(point.x - 7).toBeGreaterThan(0);
        expect(point.x + 7).toBeLessThan(clip.width);
        expect(point.y - 7).toBeGreaterThan(0);
        expect(point.y + 7).toBeLessThan(clip.height);
      }
      // The longest tail points upward/right and cannot enter controls below.
      const dx = track.end.x - track.start.x, dy = track.end.y - track.start.y;
      const length = Math.hypot(dx, dy);
      expect(track.start.x - dx / length * track.tailLength + 3).toBeLessThan(clip.width);
    }
  },
);
