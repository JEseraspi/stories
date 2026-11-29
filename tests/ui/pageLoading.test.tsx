import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { LoadingProgressBar } from '@/scenes/LoadingProgressBar';
import { useSceneActivity } from '@/scenes/useSceneActivity';
import { LoadingMotionContext } from '@/ui/loading/loadingMotion';
import { PageLoadingScreen } from '@/ui/loading/PageLoadingScreen';

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 44, bottom: 34, left: 0, right: 0 }),
}));
jest.mock('@/scenes/useSceneActivity', () => ({ useSceneActivity: jest.fn() }));
jest.mock('@/scenes/LoadingProgressBar', () => ({
  LoadingProgressBar: jest.fn(({ motionEnabled }: { motionEnabled: boolean }) => {
    const { View } = require('react-native');
    return <View testID="loading-progress-bar" accessibilityLabel={motionEnabled ? 'moving bar' : 'static bar'} />;
  }),
}));

beforeEach(() => {
  jest.useFakeTimers();
  jest.mocked(useSceneActivity).mockImplementation((active, gentle) => ({
    motionEnabled: active && gentle, foreground: true,
  }));
});
afterEach(() => { jest.useRealTimers(); });

test('the scenic landscape loader keeps its logo, copy, and one live loading status native', async () => {
  await render(<PageLoadingScreen message="Opening the story map…" />);
  expect(screen.getByRole('header', { name: 'Moonlit Tales' })).toBeOnTheScreen();
  expect(screen.getByText('A little magic is on its way')).toBeOnTheScreen();
  expect(screen.getByRole('status')).toHaveTextContent('Opening the story map…');
  expect(screen.getByRole('status')).toHaveProp('accessibilityLiveRegion', 'polite');
  expect(screen.getByTestId('loading-scenery', { includeHiddenElements: true })).toBeTruthy();
  expect(screen.queryByLabelText('moving bar')).toBeNull();
  const artwork = screen.getByTestId('loading-progress-bar', { includeHiddenElements: true });
  let decoration = artwork.parent;
  while (decoration && !decoration.props.accessibilityElementsHidden) decoration = decoration.parent;
  expect(decoration).not.toBeNull();
  expect(decoration).toHaveProp('pointerEvents', 'none');
  expect(screen.getAllByRole('progressbar')).toHaveLength(1);
  expect(screen.queryAllByRole('button')).toHaveLength(0);
});

test('a logo decoding error keeps a readable title and the current loading status', async () => {
  await render(<PageLoadingScreen message="Turning the page…" systemText />);
  await fireEvent(screen.getByRole('header', { name: 'Moonlit Tales' }), 'error', {
    nativeEvent: { error: 'The bundled image could not be decoded.' },
  });
  expect(screen.getByRole('header', { name: 'Moonlit Tales' })).toHaveTextContent('Moonlit Tales');
  expect(screen.getByRole('status')).toHaveTextContent('Turning the page…');
  expect(screen.getByRole('progressbar')).toHaveAccessibilityValue({ text: 'Loading' });
});

test('a scenery decoding error preserves native branding, status, and progress', async () => {
  await render(<PageLoadingScreen />);
  await fireEvent(screen.getByTestId('loading-scenery', { includeHiddenElements: true }), 'error', {
    nativeEvent: { error: 'The bundled scenery could not be decoded.' },
  });
  expect(screen.getByRole('header', { name: 'Moonlit Tales' })).toBeOnTheScreen();
  expect(screen.getByRole('status')).toHaveTextContent('Getting your story ready');
  expect(screen.getByRole('progressbar')).toHaveAccessibilityValue({ text: 'Loading' });
});

test('the fox eyelids wait for the background and disappear if scenery fails', async () => {
  const hidden = { includeHiddenElements: true };
  await render(<PageLoadingScreen />);
  expect(screen.queryByTestId('loading-fox-eyelids', hidden)).toBeNull();
  const scenery = screen.getByTestId('loading-scenery', hidden);
  await fireEvent(scenery, 'load');
  expect(screen.getByTestId('loading-fox-eyelids', hidden)).toBeTruthy();
  await fireEvent(scenery, 'error', { nativeEvent: { error: 'Decode failed' } });
  expect(screen.queryByTestId('loading-fox-eyelids', hidden)).toBeNull();
  expect(screen.getByRole('status')).toHaveTextContent('Getting your story ready');
});

test('context preference, local preference, and inactive pages all stop decorative progress motion', async () => {
  const view = await render(<LoadingMotionContext value={false}><PageLoadingScreen /></LoadingMotionContext>);
  expect(useSceneActivity).toHaveBeenLastCalledWith(true, false);
  expect(screen.getByTestId('loading-progress-bar', { includeHiddenElements: true }))
    .toHaveProp('accessibilityLabel', 'static bar');
  await view.rerender(<LoadingMotionContext value><PageLoadingScreen gentleMotion={false} /></LoadingMotionContext>);
  expect(useSceneActivity).toHaveBeenLastCalledWith(true, false);
  await view.rerender(<LoadingMotionContext value><PageLoadingScreen active={false} /></LoadingMotionContext>);
  expect(useSceneActivity).toHaveBeenLastCalledWith(false, true);
  expect(screen.getByTestId('loading-progress-bar', { includeHiddenElements: true }))
    .toHaveProp('accessibilityLabel', 'static bar');
  await view.rerender(<LoadingMotionContext value><PageLoadingScreen /></LoadingMotionContext>);
  expect(screen.getByTestId('loading-progress-bar', { includeHiddenElements: true }))
    .toHaveProp('accessibilityLabel', 'moving bar');
});

test('system text remains usable before bundled fonts and the default message stays live', async () => {
  await render(<PageLoadingScreen systemText />);
  expect(screen.getByRole('status')).toHaveTextContent('Getting your story ready');
  expect(screen.getByRole('status')).not.toHaveStyle({ fontFamily: 'Lora-Regular' });
  expect(screen.getByText('A little magic is on its way')).not.toHaveStyle({ fontFamily: 'Lora-Bold' });
});

test('semantic transition progress does not rerender the decorative artwork or invent resource percentages', async () => {
  const view = await render(<PageLoadingScreen message="Turning the page…" duration={1450} />);
  expect(screen.getByRole('progressbar', { name: 'Page transition' }))
    .toHaveAccessibilityValue({ min: 0, max: 100, now: 0 });
  expect(screen.queryByText(/\d+%/)).toBeNull();
  const scenicRenders = jest.mocked(LoadingProgressBar).mock.calls.length;
  await act(() => jest.advanceTimersByTime(720));
  const elapsed = screen.getByRole('progressbar').props.accessibilityValue.now as number;
  expect(elapsed).toBeGreaterThan(0);
  expect(elapsed).toBeLessThan(100);
  expect(jest.mocked(LoadingProgressBar)).toHaveBeenCalledTimes(scenicRenders);

  await view.rerender(<PageLoadingScreen message="Opening the story map…" />);
  expect(screen.getByRole('progressbar', { name: 'Getting your story ready' }))
    .toHaveAccessibilityValue({ text: 'Loading' });
  expect(screen.getByRole('progressbar').props.accessibilityValue.now).toBeUndefined();
  await act(() => jest.advanceTimersByTime(5000));
  expect(screen.getByRole('progressbar').props.accessibilityValue.now).toBeUndefined();
  expect(screen.getByRole('status')).toHaveTextContent('Opening the story map…');
});

test('a static transition completes its semantic progress while decorative motion stays stopped', async () => {
  await render(<PageLoadingScreen gentleMotion={false} duration={300} />);
  expect(screen.getByTestId('loading-progress-bar', { includeHiddenElements: true }))
    .toHaveProp('accessibilityLabel', 'static bar');
  expect(screen.getByRole('progressbar')).toHaveAccessibilityValue({ now: 0 });
  await act(() => jest.advanceTimersByTime(300));
  expect(screen.getByRole('progressbar')).toHaveAccessibilityValue({ now: 100 });
});
