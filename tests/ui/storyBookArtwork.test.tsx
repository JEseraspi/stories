import { expect, test } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';

import { getStoryBookGeometry, sampleStoryBookMotion } from '@/layout/storyBookPresentation';
import { StoryBookArtwork } from '@/scenes/StoryBookArtwork';

const binding = { leather: '#123d39', spine: '#092a29', ribbon: '#e5b54e' };
const clock = { value: 0 } as SharedValue<number>;
const artwork = { storyId: 'bibi-bella', source: 1, title: 'Bibi & Bella', width: 164, height: 216,
  labelScale: 1, binding, selected: false, clock, motionEnabled: true, phase: 0.3 };

test.each([[110, 145], [164, 216], [270, 356], [310, 409]])('a %i by %i book reserves space for real depth inside its fixed frame', (width, height) => {
  const book = getStoryBookGeometry(width, height);
  expect(book.volumeWidth + book.inset * 2).toBeLessThanOrEqual(width);
  expect(book.volumeHeight + 16).toBeLessThan(height);
  expect(book.frontWidth + book.pageDepth).toBeCloseTo(book.volumeWidth);
  expect(book.frontHeight + book.bottomDepth).toBeCloseTo(book.volumeHeight);
  expect(book.pageDepth).toBeGreaterThanOrEqual(7);
  expect(book.bottomDepth).toBeGreaterThanOrEqual(4);
  expect(book.spineWidth).toBeGreaterThanOrEqual(11);
  // The hover stays inside its reserved frame, including restrained tilt.
  expect(book.inset).toBeGreaterThan(6);
  expect(book.maxLift).toBeGreaterThan(0);
  expect(book.maxLift).toBeLessThanOrEqual(10);
  expect(book.volumeTop - book.maxLift).toBeGreaterThanOrEqual(12);
  expect(book.volumeTop + book.volumeHeight).toBeLessThan(height);
  expect(book.volumeTop + book.volumeHeight).toBeCloseTo(height - 12);
  // The aura extends four points above the volume and grows 2.5%; include the
  // highest rotated corner rather than proving only that its origin fits.
  const auraHeadroom = 4 + (book.volumeHeight + 8) * 0.025 / 2;
  const rockingHeadroom = book.volumeWidth / 2 * Math.sin(2.3 * Math.PI / 180);
  expect(book.volumeTop - book.maxLift - auraHeadroom - rockingHeadroom).toBeGreaterThanOrEqual(0);
});

test('zero or invalid layout data never creates a nonfinite or negative volume', () => {
  for (const invalid of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
    const book = getStoryBookGeometry(invalid, invalid);
    expect(Object.values(book).every(value => Number.isFinite(value) && value >= 0)).toBe(true);
    expect(book.frameWidth).toBe(0);
    expect(book.volumeWidth).toBe(0);
  }
});

test('magical hovering and rocking stay bounded and resolve to a fixed dimensional pose when disabled', () => {
  const staticPose = sampleStoryBookMotion(0, 0, false);
  expect(staticPose.yaw).toBe(-12);
  expect(staticPose.roll).toBe(-1.5);
  expect(staticPose.pitch).toBe(2);
  expect(staticPose.lift).toBe(0);
  expect(staticPose.auraOpacity).toBe(0.18);
  expect(staticPose.auraScale).toBe(1);
  expect(staticPose.pageGlowOpacity).toBe(0.1);
  expect(staticPose.ribbonRoll).toBe(0);
  expect(staticPose.sheenOpacity).toBe(0);
  for (const phase of [0, 0.3, 0.7]) {
    for (let index = 0; index <= 100; index++) {
      const frame = sampleStoryBookMotion(index / 100, phase, true);
      expect(frame.lift).toBeGreaterThanOrEqual(-10);
      expect(frame.lift).toBeLessThanOrEqual(0);
      expect(frame.yaw).toBeGreaterThanOrEqual(-13.601);
      expect(frame.yaw).toBeLessThanOrEqual(-10.399);
      expect(frame.roll).toBeGreaterThanOrEqual(-2.301);
      expect(frame.roll).toBeLessThanOrEqual(-0.699);
      expect(frame.pitch).toBeGreaterThanOrEqual(0.5);
      expect(frame.pitch).toBeLessThanOrEqual(3.5);
      expect(frame.auraOpacity).toBeGreaterThanOrEqual(0.24);
      expect(frame.auraOpacity).toBeLessThanOrEqual(0.461);
      expect(frame.auraScale).toBeGreaterThanOrEqual(1);
      expect(frame.auraScale).toBeLessThanOrEqual(1.025);
      expect(frame.pageGlowOpacity).toBeGreaterThanOrEqual(0.1);
      expect(frame.pageGlowOpacity).toBeLessThanOrEqual(0.301);
      expect(Math.abs(frame.ribbonRoll)).toBeLessThanOrEqual(3);
      expect(sampleStoryBookMotion(index / 100, phase, false)).toEqual(staticPose);
    }
    const first = sampleStoryBookMotion(0, phase, true);
    const last = sampleStoryBookMotion(1, phase, true);
    for (const key of ['lift', 'roll', 'yaw', 'pitch', 'shadowOpacity', 'shadowScale', 'auraOpacity',
      'auraScale', 'pageGlowOpacity', 'ribbonRoll', 'sheenOpacity'] as const) {
      expect(first[key]).toBeCloseTo(last[key]);
    }
  }
  expect(sampleStoryBookMotion(0, 0, true).lift).not.toBe(sampleStoryBookMotion(0, 0.25, true).lift);
  expect(sampleStoryBookMotion(1 - 0.00001, 0, true).sheenOpacity).toBeLessThan(0.00001);
  expect(sampleStoryBookMotion(0.00001, 0, true).sheenOpacity).toBeLessThan(0.00001);
  const narrowBook = getStoryBookGeometry(110, 145);
  const largeBook = getStoryBookGeometry(270, 356);
  expect(largeBook.maxLift).toBe(10);
  expect(narrowBook.maxLift).toBeLessThan(largeBook.maxLift);
  expect(sampleStoryBookMotion(0.25, 0, true, narrowBook.maxLift).lift).toBe(-narrowBook.maxLift);
  expect(sampleStoryBookMotion(0.25, 0, true).shadowOpacity)
    .toBeLessThan(sampleStoryBookMotion(0.75, 0, true).shadowOpacity);
  expect(sampleStoryBookMotion(0.25, 0, true).shadowScale)
    .toBeLessThan(sampleStoryBookMotion(0.75, 0, true).shadowScale);
});

test('the scenery has no activation target and its outer frame stays still as the interior changes', async () => {
  await render(<StoryBookArtwork {...artwork} />);
  const outer = screen.getByTestId('book-cover-bibi-bella');
  expect(outer).toHaveStyle({ width: 164, height: 216 });
  expect(outer.props.pointerEvents).toBe('none');
  expect(outer.props.accessible).toBe(false);
  expect(screen.queryAllByRole('button')).toHaveLength(0);
  expect(screen.getByTestId('book-pages-bibi-bella', { includeHiddenElements: true })).toBeOnTheScreen();
  expect(screen.getByTestId('book-volume-bibi-bella')).toBeOnTheScreen();
  expect(screen.getByTestId('book-sheen-bibi-bella')).toBeOnTheScreen();
  expect(screen.getByTestId('book-edge-aura-bibi-bella')).toBeOnTheScreen();
  expect(screen.getByTestId('book-page-glow-bibi-bella')).toBeOnTheScreen();
  expect(screen.queryAllByTestId(/^book-glint-/)).toHaveLength(0);
  expect(screen.queryByTestId('book-selection-glow-bibi-bella', { includeHiddenElements: true })).toBeNull();
  await screen.rerender(<StoryBookArtwork {...artwork} width={270} height={356} motionEnabled={false} selected />);
  expect(screen.getByTestId('book-cover-bibi-bella')).toHaveStyle({ width: 270, height: 356 });
  expect(screen.getByTestId('book-cover-bibi-bella')).not.toHaveStyle({ shadowColor: '#ffc257' });
  expect(screen.getByTestId('book-front-board-bibi-bella')).toHaveStyle({ shadowColor: '#ffc257',
    backgroundColor: binding.leather });
  expect(screen.getByTestId('book-pages-bibi-bella', { includeHiddenElements: true })).toBeOnTheScreen();
  expect(screen.getByTestId('book-sheen-bibi-bella')).toHaveStyle({ opacity: 0 });
  const selectedAura = StyleSheet.flatten(screen.getByTestId('book-edge-aura-bibi-bella').props.style);
  expect(selectedAura.transform).toEqual([{ scale: 1 }]);
  expect(screen.getByTestId('book-page-glow-bibi-bella')).toHaveStyle({ opacity: 0.1 });
  expect(screen.getByTestId('book-ribbon-bibi-bella')).toHaveStyle({ transform: [{ rotateZ: '0deg' }] });
  expect(screen.queryAllByTestId(/^book-glint-/)).toHaveLength(0);
  expect(screen.getByText('Bibi & Bella').props.maxFontSizeMultiplier).toBe(1.2);
  expect(screen.getByTestId('book-selection-glow-bibi-bella', { includeHiddenElements: true })).toBeOnTheScreen();
  expect(screen.queryAllByTestId(/^book-selection-light-bibi-bella-/, { includeHiddenElements: true })).toHaveLength(0);
  await screen.rerender(<StoryBookArtwork {...artwork} width={270} height={356} motionEnabled={false} />);
  const unselectedAura = StyleSheet.flatten(screen.getByTestId('book-edge-aura-bibi-bella').props.style);
  expect(selectedAura.opacity).toBeGreaterThan(unselectedAura.opacity);
  expect(unselectedAura.transform).toEqual(selectedAura.transform);
  expect(screen.getByTestId('book-cover-bibi-bella')).toHaveStyle({ width: 270, height: 356 });
  expect(screen.queryByTestId('book-selection-glow-bibi-bella', { includeHiddenElements: true })).toBeNull();
});

test('an unmeasured frame retains safe dimensions without creating invalid SVG drawing bounds', async () => {
  await render(<StoryBookArtwork {...artwork} width={0} height={0} />);
  expect(screen.getByTestId('book-cover-bibi-bella')).toHaveStyle({ width: 0, height: 0 });
  expect(screen.queryByTestId('book-pages-bibi-bella')).toBeNull();
});
