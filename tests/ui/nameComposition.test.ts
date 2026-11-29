import { expect, test } from '@jest/globals';

import {
  getNameBackgroundTransform, getNameComposition, mapNameArtworkRect, nameDoorArtwork, nameDoorPivot,
} from '@/layout/nameComposition';

const sizes = [[720, 320], [844, 390], [900, 480], [1024, 768], [1280, 900]] as const;

test.each(sizes)('landscape treehouse covers %dx%d and retains its door hinge', (width, height) => {
  const plate = getNameBackgroundTransform(width, height);
  expect(plate.artWidth).toBe(1536);
  expect(plate.artHeight).toBe(1024);
  expect(plate.x).toBeLessThanOrEqual(0);
  expect(plate.y).toBeLessThanOrEqual(0);
  expect(plate.x + plate.artWidth * plate.scale).toBeGreaterThanOrEqual(width);
  expect(plate.y + plate.artHeight * plate.scale).toBeGreaterThanOrEqual(height);
  const door = mapNameArtworkRect(nameDoorArtwork, plate);
  expect(door.x + door.width * nameDoorPivot.x).toBeGreaterThanOrEqual(0);
  expect(door.x + door.width).toBeLessThan(width);
});

test.each(sizes)('fox stays in the scenery and stands on the painted deck at %dx%d', (width, height) => {
  const { fox, foxFace, baseline, sceneryWidth, lanterns } = getNameComposition(width, height, 34);
  const plate = getNameBackgroundTransform(width, height);
  expect(sceneryWidth).toBe(width * 0.54);
  expect(fox.x).toBeGreaterThanOrEqual(0);
  expect(fox.x + fox.width).toBeLessThanOrEqual(sceneryWidth);
  expect(foxFace.y).toBeGreaterThanOrEqual(0);
  expect(foxFace.x + foxFace.width).toBeLessThanOrEqual(sceneryWidth);
  expect(fox.y + fox.height * 0.92).toBeCloseTo(baseline);
  expect(baseline).toBeCloseTo(plate.y + 780 * plate.scale);
  for (const lamp of lanterns) {
    expect(lamp.x).toBeGreaterThanOrEqual(0);
    expect(lamp.x + lamp.width).toBeLessThanOrEqual(sceneryWidth);
  }
});

test('measuring a taller form preserves the fox and painted deck alignment', () => {
  expect(getNameComposition(844, 600, 460)).toEqual(getNameComposition(844, 600, 320));
});
