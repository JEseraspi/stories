import { beforeEach, expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';

import { storyMapCopy, storyMapStories } from '@/content/locales/en/storyMap';
import { storyCatalog } from '@/content/storyCatalog';
import { getStoryMapLayout } from '@/layout/storyMapLayout';
import { StoryLibraryFox } from '@/scenes/StoryLibraryFox';
import { StoryShelfBook } from '@/ui/story-map/StoryShelfBook';

jest.mock('@/content/storyMapAssets', () => ({
  storyMapAssets: {}, storyMapFox: 1, storyMapFoxBlink: 2, storyMapFoxCurious: 3,
  storyMapFoxIdleFrames: [10, 11, 12, 13, 14, 15],
  storyMapBookLeatherTexture: 1, storyMapBookPaperTexture: 1,
}));

const clock = { value: 0 } as SharedValue<number>;
beforeEach(() => { clock.value = 0; });

test.each([
  { size: 'small landscape phone', width: 667, height: 375 },
  { size: 'landscape phone', width: 844, height: 390 },
  { size: 'tablet', width: 1366, height: 1024 },
  { size: 'short landscape phone', width: 568, height: 320 },
])('a $size shelf item has one reachable book and no scenery slot', async ({ width, height }) => {
  const layout = getStoryMapLayout({ width, height });
  const story = storyCatalog[0]!;
  const select = jest.fn();
  await render(<StoryShelfBook story={story} index={0} layout={layout} revision="horizontal"
    disabled={false} selected clock={clock} motionEnabled={false} onSelect={select} onTarget={() => {}} />);
  const book = screen.getByTestId(`book-${story.storyId}`);
  const button = within(book).getByRole('button');
  expect(button).toBeEnabled();
  expect(button).toBeSelected();
  expect(button.props.accessibilityLabel).toBe(`${storyMapStories[story.textKey]!.title}. Story preview`);
  expect(screen.getAllByRole('button')).toHaveLength(1);
  expect(book).toHaveStyle({ width: layout.tileWidth });
  expect(screen.getByTestId(`book-cover-${story.storyId}`, { includeHiddenElements: true }))
    .toHaveStyle({ width: layout.bookWidth, height: layout.bookHeight });
  expect(within(book).getByText(storyMapCopy.estimatedLength(story.estimatedMinutes))).toBeOnTheScreen();
  expect(screen.queryByTestId('story-library-fox', { includeHiddenElements: true })).toBeNull();
  expect(screen.queryByTestId('story-library-fox-slot', { includeHiddenElements: true })).toBeNull();
  await fireEvent.press(button);
  expect(select).toHaveBeenCalledWith(story.storyId);
  expect(screen.queryByText(/Finished|In progress|Ready to play/)).toBeNull();
});

test('hovering changes only the book volume while the native target and plaque remain fixed', async () => {
  const story = storyCatalog[0]!;
  const layout = getStoryMapLayout({ width: 844, height: 390 });
  const props = { story, index: 0, layout, revision: 'hover', disabled: false, selected: true,
    clock, onSelect: () => {}, onTarget: () => {} };
  await render(<StoryShelfBook {...props} motionEnabled />);
  const target = () => StyleSheet.flatten(within(screen.getByTestId(`book-${story.storyId}`)).getByRole('button').props.style);
  const volume = () => StyleSheet.flatten(screen.getByTestId(`book-volume-${story.storyId}`,
    { includeHiddenElements: true }).props.style);
  const targetBefore = target();
  const volumeBefore = volume().transform;
  clock.value = 0.25;
  await screen.rerender(<StoryShelfBook {...props} motionEnabled />);
  expect(volume().transform).not.toEqual(volumeBefore);
  expect(target()).toEqual(targetBefore);
  expect(target().transform).toBeUndefined();
  await screen.rerender(<StoryShelfBook {...props} motionEnabled={false} />);
  const still = volume().transform;
  clock.value = 0.75;
  await screen.rerender(<StoryShelfBook {...props} motionEnabled={false} />);
  expect(volume().transform).toEqual(still);
  expect(target()).toEqual(targetBefore);
  expect(screen.getByTestId(`book-pages-${story.storyId}`, { includeHiddenElements: true })).toBeOnTheScreen();
  expect(screen.queryAllByTestId(/^book-glint-/)).toHaveLength(0);
});

test('disabled book controls reject activation and retain live wrapping titles at large text', async () => {
  const story = storyCatalog[1]!;
  const layout = getStoryMapLayout({ width: 844, height: 390, fontScale: 1.7, largerText: true });
  const select = jest.fn();
  await render(<StoryShelfBook story={story} index={1} layout={layout} revision="large-text"
    disabled selected={false} clock={clock} motionEnabled={false} onSelect={select} onTarget={() => {}} />);
  const button = screen.getByRole('button');
  expect(button).toBeDisabled();
  await fireEvent.press(button);
  expect(select).not.toHaveBeenCalled();
  const title = screen.getAllByText(storyMapStories[story.textKey]!.shortTitle).at(-1)!;
  expect(title.props.numberOfLines).toBeUndefined();
  expect(screen.getByTestId(`book-cover-${story.storyId}`, { includeHiddenElements: true }))
    .toHaveStyle({ width: layout.bookWidth, height: layout.bookHeight });
});

test('the background fox is fixed decorative scenery with its visible silhouette inside the supplied region', async () => {
  const bounds = { x: 200, y: 520, width: 170, height: 240 };
  await render(<StoryLibraryFox bounds={bounds} motionEnabled={false} />);
  const layer = screen.getByTestId('story-library-background-fox', { includeHiddenElements: true });
  expect(layer.props.pointerEvents).toBe('none');
  expect(layer.props.accessibilityElementsHidden).toBe(true);
  expect(layer).toHaveStyle({ position: 'absolute', left: bounds.x, top: bounds.y,
    width: bounds.width, height: bounds.height });
  expect(screen.queryAllByRole('button')).toHaveLength(0);
  const fox = screen.getByTestId('story-library-fox-sprites', { includeHiddenElements: true });
  expect(fox).toHaveStyle({ transform: [{ scaleX: -1 }] });
  expect(screen.getByTestId('story-library-fox-fallback', { includeHiddenElements: true }).props.source).toBe(1);
  const firstFrame = screen.getByTestId('story-library-fox-frame-0', { includeHiddenElements: true });
  expect(firstFrame.props.source).toBe(10);
  await fireEvent(firstFrame, 'load');
  expect(screen.queryByTestId('story-library-fox-fallback', { includeHiddenElements: true })).toBeNull();
  expect(firstFrame).toHaveStyle({ opacity: 1 });
  expect(screen.getByTestId('story-library-fox-ground-shadow', { includeHiddenElements: true })).toBeOnTheScreen();
  const image = StyleSheet.flatten(fox.props.style);
  const alpha = { left: image.left + image.width * 6 / 192,
    right: image.left + image.width * 187 / 192,
    top: image.top + image.height * 5 / 208,
    bottom: image.top + image.height * 203 / 208 };
  // Fitted pixel bounds can land a floating-point epsilon either side of zero.
  expect(alpha.left).toBeGreaterThanOrEqual(-0.00001);
  expect(alpha.right).toBeLessThanOrEqual(bounds.width + 0.00001);
  expect(alpha.top).toBeGreaterThanOrEqual(-0.00001);
  expect(alpha.bottom).toBeCloseTo(bounds.height - 4);
});

test('invalid background regions do not produce invalid image or lamp dimensions', async () => {
  await render(<StoryLibraryFox bounds={{ x: 0, y: 0, width: 0, height: 100 }} motionEnabled={false} />);
  expect(screen.queryByTestId('story-library-background-fox', { includeHiddenElements: true })).toBeNull();
});
