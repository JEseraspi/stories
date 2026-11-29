import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import { AccessibilityInfo, AppState, BackHandler, Dimensions, StyleSheet, Text } from 'react-native';

import { storyMapCopy, storyMapStories } from '@/content/locales/en/storyMap';
import { storyCatalog, type StoryMapEntry } from '@/content/storyCatalog';
import { motion } from '@/scenes/motion';
import { StoryBookArtwork } from '@/scenes/StoryBookArtwork';
import { StoryLibraryLights } from '@/scenes/StoryLibraryLights';
import { useAmbientCycle } from '@/scenes/useAmbientCycle';
import { StoryMapScreen } from '@/ui/story-map/StoryMapScreen';

let mockSafeAreaInsets = { top: 20, bottom: 20, left: 0, right: 0 };

jest.mock('@/content/storyMapAssets', () => ({
  storyMapAssets: {}, storyMapWideBackground: 2, storyMapFox: 1,
  storyMapFoxIdleFrames: [10, 11, 12, 13, 14, 15],
  storyMapBookLeatherTexture: 1, storyMapBookPaperTexture: 1,
}));
// Real native cards exercise pagination/selection. Drawing has separate tests;
// JavaScript behavior does not establish native rendering or device results.
jest.mock('@/scenes/StoryBookArtwork', () => {
  const actual = jest.requireActual<typeof import('@/scenes/StoryBookArtwork')>('@/scenes/StoryBookArtwork');
  return { ...actual, StoryBookArtwork: jest.fn(actual.StoryBookArtwork) };
});
jest.mock('@/scenes/useAmbientCycle', () => {
  const actual = jest.requireActual<typeof import('@/scenes/useAmbientCycle')>('@/scenes/useAmbientCycle');
  return { ...actual, useAmbientCycle: jest.fn(actual.useAmbientCycle) };
});
jest.mock('@/scenes/StoryLibraryLights', () => {
  const actual = jest.requireActual<typeof import('@/scenes/StoryLibraryLights')>('@/scenes/StoryLibraryLights');
  return { ...actual, StoryLibraryLights: jest.fn(() => null) };
});
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => mockSafeAreaInsets }));

beforeEach(() => {
  AppState.currentState = 'active';
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
  mockSafeAreaInsets = { top: 20, bottom: 20, left: 0, right: 0 };
  Dimensions.set({ window: { width: 1280, height: 720, scale: 2, fontScale: 1 } });
});
afterEach(() => { jest.useRealTimers(); });

const defaultActions = { onBack: jest.fn(), onOpenSettings: jest.fn() };
const labelFor = (story: StoryMapEntry) => `${storyMapStories[story.textKey]!.title}. ${story.availability === 'playable' ? 'Ready to play' : 'Story preview'}`;
const cardsOnPage = (entries: readonly StoryMapEntry[] = storyCatalog) =>
  entries.filter(story => screen.queryByTestId(`book-${story.storyId}`));
const closePreview = async () => fireEvent.press(screen.getByRole('button', { name: 'Close story preview' }));
const currentBookArtwork = () => storyCatalog.filter(story =>
  screen.queryByTestId(`book-${story.storyId}`, { includeHiddenElements: true })).map(story =>
  jest.mocked(StoryBookArtwork).mock.calls.filter(call => call[0].storyId === story.storyId).at(-1)![0]);
const bookCycle = () => jest.mocked(useAmbientCycle).mock.calls.filter(call => call[1] === motion.storyBooks).at(-1)!;
const expectBookMotion = (enabled: boolean) => {
  expect(currentBookArtwork().map(book => book.motionEnabled)).toEqual([enabled, enabled, enabled]);
  expect(bookCycle()).toEqual([enabled, motion.storyBooks, 'loop']);
};

test.each([{ width: 844, height: 390 }, { width: 1280, height: 720 }, { width: 1593, height: 1053 }])(
  'the $width by $height collection begins with three dimensional books and no automatic preview', async dimensions => {
    await act(() => Dimensions.set({ window: { ...dimensions, scale: 2, fontScale: 1 } }));
    await render(<StoryMapScreen {...defaultActions} />);
    expect(screen.getByRole('header', { name: storyMapCopy.title })).toBeOnTheScreen();
    expect(cardsOnPage().map(story => story.storyId)).toEqual(storyCatalog.slice(0, 3).map(story => story.storyId));
    const grid = screen.getByTestId('story-map-grid');
    expect(within(screen.getByTestId('story-map-grid-row-0')).getAllByRole('button')).toHaveLength(3);
    expect(screen.queryByTestId('story-map-grid-row-1')).toBeNull();
    for (const story of storyCatalog.slice(0, 3)) {
      expect(within(grid).getByRole('button', { name: labelFor(story) })).toBeEnabled();
      expect(within(screen.getByTestId(`book-${story.storyId}`)).getAllByText(storyMapStories[story.textKey]!.shortTitle)[0])
        .toBeOnTheScreen();
      expect(screen.getByTestId(`book-pages-${story.storyId}`, { includeHiddenElements: true })).toBeOnTheScreen();
      expect(screen.getByTestId(`book-front-board-${story.storyId}`)).toBeOnTheScreen();
    }
    expect(screen.getByText('Page 1 of 4')).toBeOnTheScreen();
    expect(screen.queryByTestId('story-map-preview')).toBeNull();
    expect(screen.queryByTestId('storybook-side-preview')).toBeNull();
    expect(screen.getByTestId('story-library-page').props.horizontal).not.toBe(true);
    expect(screen.queryByTestId('story-map-trail')).toBeNull();
    expect(screen.queryByText(/Finished|In progress|Ready to play/)).toBeNull();
  }, 15000, // Cold React Native initialization can exceed Jest's five-second default on Windows.
);

test('page buttons reach every real manuscript and respect the first and final page', async () => {
  await render(<StoryMapScreen {...defaultActions} />);
  expect(screen.getByRole('button', { name: storyMapCopy.previousBooks })).toBeDisabled();
  expect(screen.getByRole('button', { name: storyMapCopy.nextBooks })).toBeEnabled();
  const found = new Set<string>();
  for (let page = 1; page <= 4; page++) {
    expect(screen.getByText(`Page ${page} of 4`)).toBeOnTheScreen();
    const expected = storyCatalog.slice((page - 1) * 3, page * 3);
    expect(cardsOnPage().map(story => story.storyId)).toEqual(expected.map(story => story.storyId));
    expect(within(screen.getByTestId('story-map-grid-row-0')).getAllByRole('button')).toHaveLength(expected.length);
    expect(screen.queryByTestId('story-map-grid-row-1')).toBeNull();
    for (const story of cardsOnPage()) found.add(story.storyId);
    if (page < 4) await fireEvent.press(screen.getByRole('button', { name: storyMapCopy.nextBooks }));
  }
  expect(found.size).toBe(11);
  expect(screen.getByRole('button', { name: storyMapCopy.nextBooks })).toBeDisabled();
  expect(screen.getByRole('button', { name: storyMapCopy.previousBooks })).toBeEnabled();
  for (let page = 3; page >= 1; page--) {
    await fireEvent.press(screen.getByRole('button', { name: storyMapCopy.previousBooks }));
    expect(screen.getByText(`Page ${page} of 4`)).toBeOnTheScreen();
    expect(cardsOnPage()).toHaveLength(3);
  }
  expect(screen.getByRole('button', { name: storyMapCopy.previousBooks })).toBeDisabled();
});

test('the first six books each have a distinct binding color', async () => {
  await render(<StoryMapScreen {...defaultActions} />);
  const colors: unknown[] = [];
  for (let page = 0; page < 2; page++) {
    for (const story of cardsOnPage()) {
      colors.push(StyleSheet.flatten(screen.getByTestId(`book-front-board-${story.storyId}`).props.style).backgroundColor);
    }
    if (page === 0) await fireEvent.press(screen.getByRole('button', { name: storyMapCopy.nextBooks }));
  }
  expect(colors.every(color => typeof color === 'string' && color.length > 0)).toBe(true);
  expect(new Set(colors).size).toBe(6);
});

test('three floating books share one clock with stable staggered poses while native targets stay fixed', async () => {
  await render(<StoryMapScreen {...defaultActions} />);
  await waitFor(() => expectBookMotion(true));
  const firstBooks = currentBookArtwork();
  const clock = firstBooks[0]!.clock;
  const phases = firstBooks.map(book => book.phase);
  expect(new Set(phases).size).toBe(3);
  expect(firstBooks.every(book => book.clock === clock)).toBe(true);
  for (const story of cardsOnPage()) {
    const button = screen.getByRole('button', { name: labelFor(story) });
    expect(StyleSheet.flatten(button.props.style).transform).toBeUndefined();
  }
  await act(() => Dimensions.set({ window: { width: 844, height: 390, scale: 3, fontScale: 1 } }));
  expectBookMotion(true);
  expect(currentBookArtwork().map(book => book.phase)).toEqual(phases);
  // Reanimated's Jest adapter recreates SharedValue objects on rerender. Verify
  // one shared source per presentation, rather than native object lifetimes.
  expect(new Set(currentBookArtwork().map(book => book.clock)).size).toBe(1);
  await fireEvent.press(screen.getByRole('button', { name: storyMapCopy.nextBooks }));
  expectBookMotion(true);
  expect(new Set(currentBookArtwork().map(book => book.clock)).size).toBe(1);
  expect(new Set(currentBookArtwork().map(book => book.phase)).size).toBe(3);
});

test('a larger catalog remains reachable through discrete pages', async () => {
  const entries: readonly StoryMapEntry[] = Array.from({ length: 24 }, (_, index) => ({
    ...storyCatalog[index % storyCatalog.length]!, storyId: `story-${index + 1}`,
  }));
  await render(<StoryMapScreen {...defaultActions} entries={entries} />);
  const found = new Set<string>();
  for (let page = 1; page <= 8; page++) {
    expect(screen.getByText(`Page ${page} of 8`)).toBeOnTheScreen();
    expect(cardsOnPage(entries)).toHaveLength(3);
    for (const story of cardsOnPage(entries)) found.add(story.storyId);
    if (page < 8) await fireEvent.press(screen.getByRole('button', { name: storyMapCopy.nextBooks }));
  }
  expect(found.size).toBe(24);
  expect(screen.getByRole('button', { name: storyMapCopy.nextBooks })).toBeDisabled();
});

test('a card opens its matching popup and blocks the dimmed collection until Close', async () => {
  const settings = jest.fn();
  await render(<StoryMapScreen {...defaultActions} onOpenSettings={settings} musicControl={<Text>Music control</Text>} />);
  await fireEvent.press(screen.getByRole('button', { name: storyMapCopy.nextBooks }));
  const story = storyCatalog[4]!;
  const copy = storyMapStories[story.textKey]!;
  await fireEvent.press(screen.getByRole('button', { name: labelFor(story) }));
  expect(screen.getByRole('header', { name: copy.title })).toBeOnTheScreen();
  expect(screen.getByText(copy.setting)).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Read preview' })).toBeOnTheScreen();
  expect(screen.getByTestId('story-library-page', { includeHiddenElements: true }).props.accessibilityElementsHidden)
    .toBe(true);
  expect(screen.getByRole('button', { name: labelFor(story), includeHiddenElements: true })).toBeDisabled();
  expect(screen.queryByRole('button', { name: storyMapCopy.settings })).toBeNull();
  expect(screen.queryByRole('button', { name: storyMapCopy.nextBooks })).toBeNull();
  expect(screen.queryByTestId('story-map-music-dock')).toBeNull();
  expect(screen.queryByRole('button', { name: storyMapCopy.backToMap })).toBeNull();
  await closePreview();
  expect(screen.getByRole('button', { name: labelFor(story) })).toBeSelected();
  expect(screen.getByTestId('story-map-music-dock')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: storyMapCopy.settings }));
  expect(settings).toHaveBeenCalledTimes(1);
});

test('closing a second-page preview preserves its page and selected book', async () => {
  await render(<StoryMapScreen {...defaultActions} />);
  await fireEvent.press(screen.getByRole('button', { name: storyMapCopy.nextBooks }));
  const last = storyCatalog[5]!;
  await fireEvent.press(screen.getByRole('button', { name: labelFor(last) }));
  expect(screen.getByRole('header', { name: storyMapStories[last.textKey]!.title })).toBeOnTheScreen();
  await closePreview();
  expect(screen.getByText('Page 2 of 4')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: labelFor(last) })).toBeSelected();
  expect(cardsOnPage()).toHaveLength(3);
});

test.each(storyCatalog.filter(story => story.availability === 'preview'))('the supplied $storyId opens a real excerpt without starting gameplay', async story => {
  const start = jest.fn();
  const copy = storyMapStories[story.textKey]!;
  await render(<StoryMapScreen {...defaultActions} entries={[story]} onStartStory={start} />);
  await fireEvent.press(screen.getByRole('button', { name: labelFor(story) }));
  expect(screen.queryByText(copy.excerpt)).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Read preview' }));
  expect(screen.getByText(copy.excerpt)).toBeOnTheScreen();
  expect(screen.getByText(copy.characters.join(', '))).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: /Start story|Continue story|Start again/ })).toBeNull();
  expect(start).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: 'Return to story preview' }));
  expect(screen.queryByText(copy.excerpt)).toBeNull();
  expect(screen.getByRole('button', { name: 'Read preview' })).toBeOnTheScreen();
});

test('the first playable book opens its real story action while other books keep previews', async () => {
  const start = jest.fn();
  await render(<StoryMapScreen {...defaultActions} onStartStory={start} playActionLabel="Continue story" playableStatus="In progress" />);
  await fireEvent.press(screen.getByRole('button', { name: labelFor(storyCatalog[0]!) }));
  expect(screen.getByText('In progress')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Continue story' }));
  expect(start).toHaveBeenCalledWith('bibi-bella');
});

test('resizing and enlarged text preserve the second-page popup and expanded reading', async () => {
  await render(<StoryMapScreen {...defaultActions} />);
  await fireEvent.press(screen.getByRole('button', { name: storyMapCopy.nextBooks }));
  const story = storyCatalog[4]!;
  const copy = storyMapStories[story.textKey]!;
  await fireEvent.press(screen.getByRole('button', { name: labelFor(story) }));
  await fireEvent.press(screen.getByRole('button', { name: 'Read preview' }));
  for (const dimensions of [
    { width: 844, height: 390, scale: 3, fontScale: 1 },
    { width: 1366, height: 1024, scale: 2, fontScale: 1 },
    { width: 1000, height: 460, scale: 2, fontScale: 2 },
  ]) {
    await act(() => Dimensions.set({ window: dimensions }));
    expect(screen.getByRole('header', { name: copy.title })).toBeOnTheScreen();
    expect(screen.getByText(copy.excerpt)).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Return to story preview' })).toBeOnTheScreen();
    expect(screen.queryByTestId('storybook-side-preview')).toBeNull();
  }
  await closePreview();
  expect(screen.getByText('Page 2 of 4')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: labelFor(story) })).toBeSelected();
});

test('a press held across reflow is cancelled and a fresh activation opens the popup', async () => {
  await render(<StoryMapScreen {...defaultActions} />);
  const label = labelFor(storyCatalog[1]!);
  await fireEvent(screen.getByRole('button', { name: label }), 'pressIn');
  await act(() => Dimensions.set({ window: { width: 900, height: 480, scale: 2, fontScale: 1 } }));
  await fireEvent(screen.getByRole('button', { name: label }), 'pressOut');
  await fireEvent.press(screen.getByRole('button', { name: label }));
  expect(screen.queryByTestId('story-map-preview')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: label }));
  expect(screen.getByRole('button', { name: 'Read preview' })).toBeOnTheScreen();
});

test('notched short landscape keeps navigation outside the scrolling grid and honors safe edges', async () => {
  mockSafeAreaInsets = { top: 0, bottom: 21, left: 44, right: 44 };
  await act(() => Dimensions.set({ window: { width: 844, height: 390, scale: 3, fontScale: 2 } }));
  await render(<StoryMapScreen {...defaultActions} largerText />);
  const root = StyleSheet.flatten(screen.root!.props.style);
  expect(root.paddingLeft).toBeGreaterThanOrEqual(mockSafeAreaInsets.left);
  expect(root.paddingRight).toBeGreaterThanOrEqual(mockSafeAreaInsets.right);
  const page = screen.getByTestId('story-library-page');
  expect(page.props.horizontal).not.toBe(true);
  expect(within(page).queryByRole('button', { name: storyMapCopy.backHome })).toBeNull();
  expect(within(screen.getByTestId('story-map-fixed-navigation'))
    .getByRole('button', { name: storyMapCopy.backHome })).toBeEnabled();
  expect(within(screen.getByTestId('story-shelf-controls'))
    .getByRole('button', { name: storyMapCopy.nextBooks })).toBeEnabled();
  expect(cardsOnPage()).toHaveLength(3);
});

test('native Back closes the popup before returning Home', async () => {
  const subscribe = jest.spyOn(BackHandler, 'addEventListener');
  const back = jest.fn();
  await render(<StoryMapScreen {...defaultActions} onBack={back} />);
  await fireEvent.press(screen.getByRole('button', { name: labelFor(storyCatalog[0]!) }));
  await act(() => subscribe.mock.calls.at(-1)?.[1]({ type: 'hardwareBackPress', timeStamp: 0 }));
  expect(screen.queryByTestId('story-map-preview')).toBeNull();
  expect(back).not.toHaveBeenCalled();
  await act(() => subscribe.mock.calls.at(-1)?.[1]({ type: 'hardwareBackPress', timeStamp: 1 }));
  expect(back).toHaveBeenCalledTimes(1);
});

test('future playable registrations require an explicit start from the popup', async () => {
  const story = { ...storyCatalog[0]!, availability: 'playable' as const };
  const start = jest.fn();
  await render(<StoryMapScreen {...defaultActions} entries={[story]} onStartStory={start} />);
  await fireEvent.press(screen.getByRole('button', { name: labelFor(story) }));
  expect(start).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: storyMapCopy.startStory }));
  expect(start).toHaveBeenCalledWith(story.storyId);
});

test('an empty catalog has a readable state and working Home navigation', async () => {
  const back = jest.fn();
  await render(<StoryMapScreen {...defaultActions} entries={[]} onBack={back} />);
  expect(screen.getByText(storyMapCopy.emptyMessage)).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: storyMapCopy.nextBooks })).toBeNull();
  expect(bookCycle()).toEqual([false, motion.storyBooks, 'loop']);
  await fireEvent.press(screen.getByRole('button', { name: storyMapCopy.backHome }));
  expect(back).toHaveBeenCalledTimes(1);
});

test('inactive routes disable selection and page controls, then restore accessible static interaction', async () => {
  const label = labelFor(storyCatalog[0]!);
  await render(<StoryMapScreen {...defaultActions} active={false} />);
  expect(screen.getByRole('button', { name: label })).toBeDisabled();
  expect(screen.getByRole('button', { name: storyMapCopy.backHome })).toBeDisabled();
  expect(screen.getByRole('button', { name: storyMapCopy.nextBooks })).toBeDisabled();
  await fireEvent.press(screen.getByRole('button', { name: label }));
  expect(screen.queryByTestId('story-map-preview')).toBeNull();
  await screen.rerender(<StoryMapScreen {...defaultActions} gentleMotion={false} />);
  expect(screen.getByRole('button', { name: label })).toBeEnabled();
  await fireEvent.press(screen.getByRole('button', { name: label }));
  expect(screen.getByRole('button', { name: 'Read preview' })).toBeOnTheScreen();
});

test('library effects pause for the popup, an inactive route, and gentle motion', async () => {
  const moving = () => jest.mocked(StoryLibraryLights).mock.calls.at(-1)![0].motionEnabled;
  await render(<StoryMapScreen {...defaultActions} />);
  await waitFor(() => expect(moving()).toBe(true));
  expectBookMotion(true);
  await fireEvent.press(screen.getByRole('button', { name: labelFor(storyCatalog[0]!) }));
  expect(moving()).toBe(false);
  expectBookMotion(false);
  await closePreview();
  expect(moving()).toBe(true);
  expectBookMotion(true);
  await screen.rerender(<StoryMapScreen {...defaultActions} active={false} />);
  expect(moving()).toBe(false);
  expectBookMotion(false);
  await screen.rerender(<StoryMapScreen {...defaultActions} gentleMotion={false} />);
  expect(moving()).toBe(false);
  expectBookMotion(false);
  expect(screen.getByRole('button', { name: labelFor(storyCatalog[0]!) })).toBeEnabled();
});

test('library effects follow foreground and operating-system reduced-motion changes', async () => {
  const subscribeMotion = jest.spyOn(AccessibilityInfo, 'addEventListener');
  const subscribeLifecycle = jest.spyOn(AppState, 'addEventListener');
  const moving = () => jest.mocked(StoryLibraryLights).mock.calls.at(-1)![0].motionEnabled;
  await render(<StoryMapScreen {...defaultActions} />);
  await waitFor(() => expect(moving()).toBe(true));
  expectBookMotion(true);
  const preference = subscribeMotion.mock.calls.find(call => call[0] === 'reduceMotionChanged')?.[1];
  const lifecycle = subscribeLifecycle.mock.calls.find(call => call[0] === 'change')?.[1];
  await act(() => lifecycle?.('background'));
  expect(moving()).toBe(false);
  expectBookMotion(false);
  await act(() => lifecycle?.('active'));
  expect(moving()).toBe(true);
  expectBookMotion(true);
  await act(() => preference?.(true));
  expect(moving()).toBe(false);
  expectBookMotion(false);
  await act(() => preference?.(false));
  expect(moving()).toBe(true);
  expectBookMotion(true);
});
