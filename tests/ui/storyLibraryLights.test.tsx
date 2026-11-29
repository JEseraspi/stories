import { expect, jest, test } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';

import { getStoryLibraryLights, sampleStoryLibraryGlow } from '@/layout/storyLibraryComposition';
import { StoryLibraryLights } from '@/scenes/StoryLibraryLights';
import { useAmbientCycle } from '@/scenes/useAmbientCycle';

jest.mock('@/scenes/useAmbientCycle', () => ({
  useAmbientCycle: jest.fn(() => ({ value: 0 })),
}));

test('the landscape painting retains source-pixel star centers without cropping', () => {
  const lights = getStoryLibraryLights(1536, 1024);
  expect(lights).toHaveLength(8);
  expect(lights.find(lamp => lamp.id === 'right-lantern')).toMatchObject({ x: 1483, y: 636 });
});

test.each([
  { width: 844, height: 390, sourceWidth: 1536, sourceHeight: 1024, id: 'lantern', x: 194, y: 184 },
  { width: 1366, height: 1024, sourceWidth: 1536, sourceHeight: 1024, id: 'hanging-star', x: 318, y: 86 },
])('a light follows the background cover crop at $width × $height', input => {
  const scale = Math.max(input.width / input.sourceWidth, input.height / input.sourceHeight);
  const lamp = getStoryLibraryLights(input.width, input.height).find(light => light.id === input.id)!;
  expect(lamp.x).toBeCloseTo((input.width - input.sourceWidth * scale) / 2 + input.x * scale);
  expect(lamp.y).toBeCloseTo((input.height - input.sourceHeight * scale) / 2 + input.y * scale);
  for (const light of getStoryLibraryLights(input.width, input.height)) {
    expect(light.x + light.radius).toBeGreaterThan(0);
    expect(light.x - light.radius).toBeLessThan(input.width);
    expect(light.y + light.radius).toBeGreaterThan(0);
    expect(light.y - light.radius).toBeLessThan(input.height);
  }
});

test('invalid layout measurements do not create oversized or nonfinite effects', () => {
  for (const invalid of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
    expect(getStoryLibraryLights(invalid, 390)).toEqual([]);
    expect(getStoryLibraryLights(844, invalid)).toEqual([]);
  }
});

test('the gentle glow remains bounded, loops smoothly, and stays warm when motion stops', () => {
  for (const phase of [0, 0.8, 2.7, 4.5]) {
    for (let index = 0; index <= 100; index++) {
      const glow = sampleStoryLibraryGlow(index / 100, phase, true);
      expect(glow.opacity).toBeGreaterThanOrEqual(0.379);
      expect(glow.opacity).toBeLessThanOrEqual(0.781);
      expect(glow.scale).toBeGreaterThanOrEqual(0.919);
      expect(glow.scale).toBeLessThanOrEqual(1.081);
      expect(sampleStoryLibraryGlow(index / 100, phase, false)).toEqual({ opacity: 0.58, scale: 1 });
    }
    expect(sampleStoryLibraryGlow(0, phase, true).opacity).toBeCloseTo(sampleStoryLibraryGlow(1, phase, true).opacity);
    expect(sampleStoryLibraryGlow(0, phase, true).scale).toBeCloseTo(sampleStoryLibraryGlow(1, phase, true).scale);
  }
});

test('the scenery uses one shared clock and retains a noninteractive static layer when disabled', async () => {
  await render(<StoryLibraryLights width={844} height={390} motionEnabled />);
  expect(useAmbientCycle).toHaveBeenLastCalledWith(true, 8000, 'loop');
  expect(screen.getByTestId('story-library-lights', { includeHiddenElements: true }).props.pointerEvents).toBe('none');
  expect(screen.getByTestId('story-library-lights', { includeHiddenElements: true }).props.accessibilityElementsHidden).toBe(true);
  expect(screen.queryAllByRole('button')).toHaveLength(0);
  expect(screen.getAllByTestId(/^library-lamp-/, { includeHiddenElements: true })).toHaveLength(getStoryLibraryLights(844, 390).length);
  await screen.rerender(<StoryLibraryLights width={1366} height={1024} motionEnabled={false} />);
  expect(useAmbientCycle).toHaveBeenLastCalledWith(false, 8000, 'loop');
  expect(screen.getByTestId('library-lamp-right-lantern', { includeHiddenElements: true })).toBeOnTheScreen();
});

