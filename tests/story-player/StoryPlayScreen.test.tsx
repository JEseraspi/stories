import { beforeEach, expect, jest, test } from '@jest/globals';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import { useState } from 'react';
import { Dimensions } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { bibiBellaStory } from '@/content/stories/bibiBella';
import { createStoryProgress, reduceStory } from '@/game/storyEngine';
import { BibiBellaScene } from '@/scenes/BibiBellaScene';
import { StoryPlayScreen } from '@/ui/story-player/StoryPlayScreen';

jest.mock('@/scenes/BibiBellaScene', () => ({ BibiBellaScene: jest.fn(() => null) }));
beforeEach(() => { Dimensions.set({ window: { width: 960, height: 540, scale: 2, fontScale: 1 } }); });

const pause = jest.fn();
const resume = jest.fn();
const leave = jest.fn();
const restart = jest.fn();
const preview = jest.fn();
const listen = jest.fn();
function finishedProgress() {
  let progress = createStoryProgress(bibiBellaStory, 'ui-run');
  for (const scene of bibiBellaStory.scenes) {
    progress = reduceStory(bibiBellaStory, progress, { type: 'choose', choiceId: scene.choices[0]!.id,
      expectedRevision: progress.checkpoint.revision })!;
    progress = reduceStory(bibiBellaStory, progress, { type: 'next', expectedRevision: progress.checkpoint.revision })!;
  }
  return progress;
}
function PlayableHarness({ narration = false, spokenChoices = false, pauseFails = false, atEnding = false,
  muted = false, readTogether = false, inkArt = false, largerText = true, gentleMotion = true }:
  { narration?: boolean; spokenChoices?: boolean; pauseFails?: boolean; atEnding?: boolean; muted?: boolean; readTogether?: boolean; inkArt?: boolean; largerText?: boolean; gentleMotion?: boolean }) {
  const [progress, setProgress] = useState(() => atEnding ? finishedProgress() : createStoryProgress(bibiBellaStory, 'ui-run'));
  const [error, setError] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState(narration);
  return <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 960, height: 540 },
    insets: { top: 0, bottom: 0, left: 0, right: 0 } }}>
    <StoryPlayScreen checkpoint={progress.checkpoint} busy={false} loading={false} error={error}
      active largerText={largerText} gentleMotion={gentleMotion} inkArt={inkArt} nickname="Mia"
      onChoose={(choiceId, expectedRevision) => setProgress(current => reduceStory(bibiBellaStory, current,
        { type: 'choose', choiceId, expectedRevision }) ?? current)}
      onNext={expectedRevision => setProgress(current => reduceStory(bibiBellaStory, current,
        { type: 'next', expectedRevision }) ?? current)}
      onPause={async () => { pause();
        if (pauseFails) { setError('Save failed'); return false; }
        setProgress(current => reduceStory(bibiBellaStory, current, { type: 'pause' }) ?? current); return true; }}
      onResume={() => { resume(); setProgress(current => reduceStory(bibiBellaStory, current, { type: 'resume' }) ?? current); }}
      onLeave={leave} onRestart={restart} onSettings={jest.fn()} onRetry={jest.fn()}
      spokenChoices={spokenChoices} onPreviewChoice={preview}
      narrationMuted={muted} readTogether={readTogether}
      speaking={speaking} onShowChoices={() => setSpeaking(false)} onListen={() => { listen(); setSpeaking(value => !value); }} />
  </SafeAreaProvider>;
}

test('a child can reach the peaceful ending with one large choice and Next per page', async () => {
  await render(<PlayableHarness />);
  for (const choice of ['Give a wave', 'Choose a leaf cup', 'Go with Bella', 'Blow a goodnight kiss']) {
    expect(screen.getByRole('button', { name: choice })).toBeEnabled();
    await fireEvent.press(screen.getByRole('button', { name: choice }));
    expect(screen.queryByRole('button', { name: choice })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: choice === 'Blow a goodnight kiss' ? 'Finish story' : 'Next page' }));
  }
  expect(screen.getByText('Goodnight, friends.')).toBeOnTheScreen();
  expect(screen.getByText('Sweet dreams, Mia.')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Read story again' })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Goodnight' }));
  expect(pause).toHaveBeenCalledTimes(1);
  expect(screen.getByText('Your place is safe. Rest your eyes.')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Read story again' })).toBeNull();
}, 20000);

test('pause hides underlying choices and resumes without changing the page', async () => {
  await render(<PlayableHarness />);
  await fireEvent.press(screen.getByRole('button', { name: 'Pause story' }));
  expect(screen.queryByRole('button', { name: 'Give a wave' })).toBeNull();
  expect(screen.getByText('Bibi and Bella will wait for you.')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Keep playing' }));
  expect(screen.getByRole('button', { name: 'Give a wave' })).toBeOnTheScreen();
  expect(screen.getByLabelText('Part 1 of 4')).toBeOnTheScreen();
});

test('pause stays on the current chapter through short landscape and enlarged-text reflow', async () => {
  await render(<PlayableHarness />);
  await fireEvent.press(screen.getByRole('button', { name: 'Give a wave' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Next page' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Pause story' }));

  for (const window of [
    { width: 844, height: 390, scale: 2, fontScale: 1 },
    { width: 568, height: 320, scale: 2, fontScale: 2 },
    { width: 960, height: 540, scale: 2, fontScale: 1 },
  ]) {
    await act(async () => { Dimensions.set({ window }); });
    const popup = within(screen.getByTestId('story-pause-scroll'));
    expect(popup.getByRole('header', { name: 'A little rest' })).toBeOnTheScreen();
    for (const name of ['Keep playing', 'Storybooks', 'Settings', 'Say goodnight']) {
      expect(popup.getByRole('button', { name })).toBeEnabled();
    }
    expect(screen.queryByRole('button', { name: 'Choose a leaf cup' })).toBeNull();
    expect(jest.mocked(BibiBellaScene).mock.calls.at(-1)?.[0]).toMatchObject({ sceneId: 'dewdrop', active: false });
  }

  expect(pause).toHaveBeenCalledTimes(1);
  expect(resume).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: 'Keep playing' }));
  expect(screen.getByRole('button', { name: 'Choose a leaf cup' })).toBeEnabled();
  expect(screen.getByLabelText('Part 2 of 4')).toBeOnTheScreen();
  expect(resume).toHaveBeenCalledTimes(1);
});

test('Say goodnight keeps the saved pause through reflow and offers only the return to storybooks', async () => {
  await render(<PlayableHarness />);
  await fireEvent.press(screen.getByRole('button', { name: 'Pause story' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Say goodnight' }));
  await act(async () => { Dimensions.set({ window: { width: 568, height: 320, scale: 2, fontScale: 2 } }); });

  const popup = within(screen.getByTestId('story-pause-scroll'));
  expect(popup.getByRole('header', { name: 'Goodnight, little friend.' })).toBeOnTheScreen();
  expect(popup.getByText('Your place is safe. Rest your eyes.')).toBeOnTheScreen();
  expect(popup.getAllByRole('button')).toHaveLength(1);
  expect(screen.queryByRole('button', { name: 'Give a wave' })).toBeNull();
  expect(pause).toHaveBeenCalledTimes(1);
  expect(resume).not.toHaveBeenCalled();
  await fireEvent.press(popup.getByRole('button', { name: 'Back to storybooks' }));
  expect(leave).toHaveBeenCalledTimes(1);
});

test('replay confirmation can keep the completed place before explicitly starting again', async () => {
  await render(<PlayableHarness atEnding />);
  await fireEvent.press(screen.getByRole('button', { name: 'Read story again' }));
  expect(screen.getByRole('header', { name: 'Begin again?' })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Keep my place' }));
  expect(restart).not.toHaveBeenCalled();
  expect(screen.getByRole('header', { name: 'A little rest' })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Keep playing' }));
  expect(screen.getByRole('header', { name: 'Goodnight, friends.' })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Read story again' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Start again' }));
  expect(restart).toHaveBeenCalledTimes(1);
});

test('modal Back resumes a pause and cancels replay confirmation without restarting', async () => {
  await render(<PlayableHarness atEnding />);
  await fireEvent.press(screen.getByRole('button', { name: 'Read story again' }));
  await fireEvent(screen.getByTestId('story-pause-modal'), 'requestClose');
  expect(restart).not.toHaveBeenCalled();
  expect(resume).not.toHaveBeenCalled();
  expect(screen.queryByRole('header', { name: 'Begin again?' })).toBeNull();
  expect(screen.getByRole('header', { name: 'A little rest' })).toBeOnTheScreen();
  await fireEvent(screen.getByTestId('story-pause-modal'), 'requestClose');
  expect(resume).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('header', { name: 'Goodnight, friends.' })).toBeOnTheScreen();
});

test('modal Back leaves Goodnight without resuming the story', async () => {
  await render(<PlayableHarness />);
  await fireEvent.press(screen.getByRole('button', { name: 'Pause story' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Say goodnight' }));
  await fireEvent(screen.getByTestId('story-pause-modal'), 'requestClose');
  expect(leave).toHaveBeenCalledTimes(1);
  expect(resume).not.toHaveBeenCalled();
  expect(restart).not.toHaveBeenCalled();
});

test('accessibility escape closes the pause while preserving the current story page', async () => {
  await render(<PlayableHarness />);
  await fireEvent.press(screen.getByRole('button', { name: 'Pause story' }));
  await fireEvent(screen.getByTestId('story-pause-card'), 'accessibilityEscape');
  expect(resume).toHaveBeenCalledTimes(1);
  expect(leave).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Give a wave' })).toBeEnabled();
  expect(screen.getByLabelText('Part 1 of 4')).toBeOnTheScreen();
});

test('children can show choices before narration finishes', async () => {
  await render(<PlayableHarness narration />);
  expect(screen.queryByRole('button', { name: 'Give a wave' })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Show choices' }));
  expect(screen.getByRole('button', { name: 'Give a wave' })).toBeOnTheScreen();
});

test('spoken choice help previews first, then confirms the same choice', async () => {
  await render(<PlayableHarness spokenChoices />);
  await fireEvent.press(screen.getByRole('button', { name: 'Give a wave' }));
  expect(preview).toHaveBeenCalledWith('wave');
  expect(screen.queryByRole('button', { name: 'Next page' })).toBeNull();
  expect(screen.getByText('Tap again to choose')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Make a gentle buzz' }));
  expect(preview).toHaveBeenLastCalledWith('buzz');
  expect(screen.queryByRole('button', { name: 'Next page' })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Make a gentle buzz' }));
  expect(screen.getByRole('button', { name: 'Next page' })).toBeOnTheScreen();
});

test('a spoken choice preview survives narrow landscape reflow and confirms on the next tap', async () => {
  await render(<PlayableHarness spokenChoices />);
  await fireEvent.press(screen.getByRole('button', { name: 'Give a wave' }));
  expect(preview).toHaveBeenCalledTimes(1);
  expect(preview).toHaveBeenLastCalledWith('wave');

  for (const window of [
    { width: 320, height: 240, scale: 2, fontScale: 1 },
    { width: 568, height: 320, scale: 2, fontScale: 2 },
    { width: 960, height: 540, scale: 2, fontScale: 1 },
  ]) {
    await act(async () => { Dimensions.set({ window }); });
    expect(screen.getByRole('button', { name: 'Give a wave', selected: true })).toBeEnabled();
    expect(screen.getByText('Tap again to choose')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Next page' })).toBeNull();
    expect(screen.getByLabelText('Part 1 of 4')).toBeOnTheScreen();
    expect(preview).toHaveBeenCalledTimes(1);
  }

  await fireEvent.press(screen.getByRole('button', { name: 'Give a wave' }));
  expect(screen.getByRole('button', { name: 'Next page' })).toBeEnabled();
  expect(preview).toHaveBeenCalledTimes(1);
  expect(pause).not.toHaveBeenCalled();
  expect(resume).not.toHaveBeenCalled();
});

test('a choice press held across landscape resize is cancelled until a new press begins', async () => {
  await render(<PlayableHarness />);
  await fireEvent(screen.getByRole('button', { name: 'Give a wave' }), 'pressIn');
  await act(async () => {
    Dimensions.set({ window: { width: 568, height: 320, scale: 2, fontScale: 2 } });
  });
  await fireEvent(screen.getByRole('button', { name: 'Give a wave' }), 'pressOut');
  await fireEvent.press(screen.getByRole('button', { name: 'Give a wave' }));
  expect(screen.queryByRole('button', { name: 'Next page' })).toBeNull();
  expect(screen.getByRole('button', { name: 'Give a wave' })).toBeEnabled();

  await fireEvent(screen.getByRole('button', { name: 'Give a wave' }), 'pressIn');
  await fireEvent(screen.getByRole('button', { name: 'Give a wave' }), 'pressOut');
  await fireEvent.press(screen.getByRole('button', { name: 'Give a wave' }));
  expect(screen.getByRole('button', { name: 'Next page' })).toBeEnabled();
  expect(screen.getByLabelText('Part 1 of 4')).toBeOnTheScreen();
});

test('Goodnight does not claim a safe save when persistence fails', async () => {
  await render(<PlayableHarness atEnding pauseFails />);
  await fireEvent.press(screen.getByRole('button', { name: 'Goodnight' }));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Try again' })).toBeOnTheScreen());
  expect(screen.queryByText('Your place is safe. Rest your eyes.')).toBeNull();
});

test('large-text landscape play uses measured scenery bounds and keeps Replay outside the reading scroll', async () => {
  Dimensions.set({ window: { width: 844, height: 390, scale: 2, fontScale: 2 } });
  await render(<PlayableHarness />);
  await fireEvent(screen.getByTestId('story-play-stage'), 'layout', {
    nativeEvent: { layout: { x: 0, y: 0, width: 420, height: 248 } },
  });
  expect(jest.mocked(BibiBellaScene).mock.calls.at(-1)?.[0]).toMatchObject({ width: 420, height: 248 });
  expect(within(screen.getByTestId('story-play-toolbar')).getByRole('button', { name: 'Replay narration' })).toBeEnabled();
  const reading = within(screen.getByTestId('story-play-reading'));
  expect(reading.queryByRole('button', { name: 'Replay narration' })).toBeNull();
  expect(reading.getByRole('header', { name: 'Hello, little friends' })).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Give a wave' })).toBeEnabled();
});

test('a narrow landscape window keeps both fixed controls and compact chapter progress', async () => {
  Dimensions.set({ window: { width: 320, height: 240, scale: 2, fontScale: 1 } });
  await render(<PlayableHarness />);
  const toolbar = within(screen.getByTestId('story-play-toolbar'));
  expect(toolbar.getByRole('button', { name: 'Pause story' })).toBeEnabled();
  expect(toolbar.getByRole('button', { name: 'Replay narration' })).toBeEnabled();
  expect(toolbar.getByText('1 / 4')).toBeOnTheScreen();
  expect(toolbar.queryByText('Bibi & Bella')).toBeNull();
  expect(screen.getByRole('button', { name: 'Give a wave' })).toBeEnabled();
});

test('a muted story explains the quiet state and offers a deliberate narration start', async () => {
  await render(<PlayableHarness muted />);
  expect(screen.getByRole('button', { name: 'Give a wave' })).toBeEnabled();
  expect(screen.getByText('Story sound is off. Let’s turn it on to listen.')).toBeOnTheScreen();
  expect(within(screen.getByTestId('story-play-toolbar')).getByRole('button', { name: 'Turn sound on' })).toBeEnabled();
  await fireEvent.press(screen.getByRole('button', { name: 'Read this page aloud' }));
  expect(listen).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('button', { name: 'Stop reading' })).toBeOnTheScreen();
});

test('read-together offers an explicit Read to me action without hiding choices beforehand', async () => {
  await render(<PlayableHarness readTogether />);
  expect(screen.getByRole('button', { name: 'Give a wave' })).toBeEnabled();
  await fireEvent.press(within(screen.getByTestId('story-play-toolbar')).getByRole('button', { name: 'Read to me' }));
  expect(listen).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('button', { name: 'Show choices' })).toBeEnabled();
});


test('small ink story choices keep still picture feedback and a separate advance action when muted', async () => {
  Dimensions.set({ window: { width: 480, height: 270, scale: 2, fontScale: 1 } });
  await render(<PlayableHarness inkArt muted largerText={false} gentleMotion={false} />);
  const wave = screen.getByRole('button', { name: 'Give a wave' });
  const buzz = screen.getByRole('button', { name: 'Make a gentle buzz' });
  expect(within(wave).getByTestId('story-choice-picture-0', { includeHiddenElements: true })).toBeOnTheScreen();
  expect(within(buzz).getByTestId('story-choice-picture-1', { includeHiddenElements: true })).toBeOnTheScreen();
  expect(screen.queryByTestId('story-confirmed-picture')).toBeNull();
  await fireEvent.press(wave);
  expect(screen.getByTestId('story-confirmed-picture', { includeHiddenElements: true })).toBeOnTheScreen();
  expect(within(screen.getByTestId('story-page-actions')).getByRole('button', { name: 'Next page' })).toBeEnabled();
});

test('the illustrated dewdrop prompt reveals the existing choices without committing one', async () => {
  await render(<PlayableHarness inkArt largerText={false} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Give a wave' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Next page' }));

  expect(screen.getByLabelText('Part 2 of 4')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Share the dewdrop' })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Can you find the dewdrop?' }));

  expect(screen.getByLabelText('Part 2 of 4')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Share the dewdrop' })).toBeEnabled();
  expect(screen.getByRole('button', { name: 'Choose a leaf cup' })).toBeEnabled();
});
