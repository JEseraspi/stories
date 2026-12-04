import { expect, jest, test } from '@jest/globals';
import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import { Dimensions } from 'react-native';

import { storyMapCopy, storyMapStories } from '@/content/locales/en/storyMap';
import { storyCatalog } from '@/content/storyCatalog';
import { StoryPreviewPanel } from '@/ui/story-map/StoryPreviewPanel';

jest.mock('@/content/storyMapAssets', () => ({ storyPreviewScenes: {}, storyMapAssets: {} }));
// These tests exercise live controls and reading state. Decorative paper and
// button drawing are reviewed visually, without adding SVG traversal here.
jest.mock('react-native-svg', () => {
  const decoration = () => null;
  return { __esModule: true, default: decoration, Circle: decoration, Defs: decoration,
    G: decoration, Image: decoration, LinearGradient: decoration, Mask: decoration,
    Path: decoration, Rect: decoration, Stop: decoration };
});

const eagle = storyCatalog.find(story => story.storyId === 'ellie-eagle')!;
const eagleCopy = storyMapStories[eagle.textKey]!;
const panelProps = { selected: eagle, width: 1100, height: 620,
  layoutRevision: 'landscape', onClose: jest.fn() };

test('the landscape overview keeps live story details beside artwork and has one clear exit', async () => {
  const close = jest.fn();
  await render(<StoryPreviewPanel {...panelProps} onClose={close} />);
  expect(screen.getByRole('header', { name: eagleCopy.title })).toHaveTextContent(eagleCopy.shortTitle);
  expect(screen.getByText(storyMapCopy.previewLabel)).toBeOnTheScreen();
  expect(screen.getByText(eagleCopy.setting)).toBeOnTheScreen();
  expect(screen.getByText(storyMapCopy.estimatedLength(eagle.estimatedMinutes))).toBeOnTheScreen();
  expect(screen.getByTestId('story-map-preview-columns')).toHaveStyle({ flexDirection: 'row' });
  expect(within(screen.getByTestId('story-map-preview-artwork')).queryByText(eagleCopy.shortTitle)).toBeNull();
  const scroll = screen.getByTestId('story-map-preview-scroll');
  expect(within(scroll).queryByTestId('story-map-preview-artwork')).toBeNull();
  expect(within(scroll).getByTestId('story-map-preview-details')).toBeOnTheScreen();
  expect(within(scroll).getByRole('header', { name: eagleCopy.title })).toBeOnTheScreen();
  expect(within(scroll).getByRole('button', { name: 'Read preview' })).toBeOnTheScreen();
  expect(screen.getAllByRole('button')).toHaveLength(2);
  expect(screen.queryByRole('button', { name: storyMapCopy.backToMap })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Close story preview' }));
  expect(close).toHaveBeenCalledTimes(1);
}, 15000); // Allow cold React Native initialization on Windows.

test('Read preview opens the real excerpt and returns to the overview without starting a story', async () => {
  const start = jest.fn();
  await render(<StoryPreviewPanel {...panelProps} onStartStory={start} />);
  expect(screen.queryByText(eagleCopy.excerpt)).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Read preview' }));
  expect(screen.getByText(eagleCopy.description)).toBeOnTheScreen();
  expect(screen.getByText(eagleCopy.excerpt)).toBeOnTheScreen();
  expect(screen.getByText(eagleCopy.characters.join(', '))).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Close story preview' })).toBeOnTheScreen();
  expect(start).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: 'Return to story preview' }));
  expect(screen.queryByText(eagleCopy.excerpt)).toBeNull();
  expect(screen.getByRole('button', { name: 'Read preview' })).toBeOnTheScreen();
});

test('controlled reading survives resize while artwork stays outside the text scroller', async () => {
  const changeReading = jest.fn();
  await render(<StoryPreviewPanel {...panelProps} reading={false} onReadingChange={changeReading} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Read preview' }));
  expect(changeReading).toHaveBeenCalledWith(true);
  expect(screen.queryByText(eagleCopy.excerpt)).toBeNull();
  for (const viewport of [
    { width: 680, height: 290, largerText: true },
    { width: 1100, height: 620, largerText: false },
  ]) {
    await screen.rerender(<StoryPreviewPanel {...panelProps} {...viewport}
      reading onReadingChange={changeReading} layoutRevision={`${viewport.width}:${viewport.height}`} />);
    const scroll = screen.getByTestId('story-map-preview-scroll');
    expect(screen.getByTestId('story-map-preview-artwork')).toBeOnTheScreen();
    expect(within(scroll).queryByTestId('story-map-preview-artwork')).toBeNull();
    expect(within(scroll).getByText(eagleCopy.excerpt)).toBeOnTheScreen();
    expect(within(scroll).getByRole('button', { name: 'Return to story preview' })).toBeOnTheScreen();
  }
  await fireEvent.press(screen.getByRole('button', { name: 'Return to story preview' }));
  expect(changeReading).toHaveBeenLastCalledWith(false);
});

test('short enlarged landscapes keep artwork and Close fixed while the reading content and action scroll', async () => {
  await render(<StoryPreviewPanel {...panelProps} width={620} height={260} largerText />);
  const scroll = screen.getByTestId('story-map-preview-scroll');
  const toolbar = screen.getByTestId('story-map-preview-toolbar');
  const artwork = screen.getByTestId('story-map-preview-artwork');
  const columns = screen.getByTestId('story-map-preview-columns');
  // A larger Close label can leave less height than the old 170-point image minimum.
  await fireEvent(columns, 'layout', { nativeEvent: {
    layout: { x: 0, y: 0, width: 572, height: 96 },
  } });
  expect(artwork).toHaveStyle({ height: 96 });
  expect(within(toolbar).getByRole('button', { name: 'Close story preview' })).toBeOnTheScreen();
  expect(within(scroll).queryByRole('button', { name: 'Close story preview' })).toBeNull();
  expect(within(scroll).queryByTestId('story-map-preview-artwork')).toBeNull();
  expect(within(columns).getByTestId('story-map-preview-artwork')).toBe(artwork);
  expect(within(columns).getByTestId('story-map-preview-scroll')).toBe(scroll);
  expect(scroll.props.horizontal).not.toBe(true);
  expect(screen.getByRole('header', { name: eagleCopy.title }).props.numberOfLines).toBeUndefined();
  await fireEvent.press(within(scroll).getByRole('button', { name: 'Read preview' }));
  expect(within(scroll).getByText(eagleCopy.excerpt).props.numberOfLines).toBeUndefined();
  expect(within(scroll).getByRole('button', { name: 'Return to story preview' })).toBeOnTheScreen();
  await fireEvent.scroll(scroll, { nativeEvent: {
    contentOffset: { x: 0, y: 320 }, contentSize: { width: 260, height: 1100 },
    layoutMeasurement: { width: 260, height: 160 },
  } });
  expect(screen.getByTestId('story-map-preview-artwork')).toBe(artwork);
  expect(artwork).toHaveStyle({ height: 96 });
  expect(within(scroll).queryByTestId('story-map-preview-artwork')).toBeNull();
  expect(within(scroll).getByText(eagleCopy.excerpt)).toBeOnTheScreen();
  expect(screen.getByTestId('story-map-preview')).toHaveStyle({ width: 620, height: 260 });
});

test('selecting another manuscript resets locally expanded reading', async () => {
  await render(<StoryPreviewPanel {...panelProps} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Read preview' }));
  const next = storyCatalog[0]!;
  await screen.rerender(<StoryPreviewPanel {...panelProps} selected={next} />);
  expect(screen.queryByText(eagleCopy.excerpt)).toBeNull();
  expect(screen.getByRole('header', { name: storyMapStories[next.textKey]!.title })).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Read preview' })).toBeOnTheScreen();
});

test('a playable registration starts only from its explicit action', async () => {
  const start = jest.fn();
  await render(<StoryPreviewPanel {...panelProps} selected={{ ...eagle, availability: 'playable' }}
    onStartStory={start} />);
  expect(start).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: storyMapCopy.startStory }));
  expect(start).toHaveBeenCalledTimes(1);
  expect(start).toHaveBeenCalledWith(eagle.storyId);
  expect(screen.queryByTestId('story-map-reading-preview')).toBeNull();
});

test('short landscape exposes the playable action next to Close before any scrolling', async () => {
  await act(() => Dimensions.set({ window: { width: 568, height: 320, scale: 2, fontScale: 1 } }));
  const start = jest.fn();
  await render(<StoryPreviewPanel {...panelProps} width={544} height={296}
    selected={{ ...eagle, availability: 'playable' }} onStartStory={start} playActionLabel="Continue story" />);
  const toolbar = within(screen.getByTestId('story-map-preview-toolbar'));
  expect(toolbar.getByRole('button', { name: 'Close story preview' })).toBeOnTheScreen();
  expect(within(screen.getByTestId('story-map-preview-scroll')).queryByRole('button', { name: 'Continue story' })).toBeNull();
  await fireEvent.press(toolbar.getByRole('button', { name: 'Continue story' }));
  expect(start).toHaveBeenCalledWith(eagle.storyId);
});
