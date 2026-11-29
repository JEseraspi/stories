import { afterEach, expect, jest, test } from '@jest/globals';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { bibiBellaStory } from '@/content/stories/bibiBella';
import { bibiBellaNarration } from '@/content/bibiBellaAudio';
import { createStoryProgress, reduceStory } from '@/game/storyEngine';
import { DEFAULT_SETTINGS as mockSettings } from '@/game/settings';
import { StorySessionProvider, useStorySession } from '@/game/session/StorySessionProvider';
import type { StoryNarrationAdapter } from '@/services/storyNarration.types';
import { createStoryNarrationAdapter } from '@/services/storyNarrationAdapter.web';
import { createStoryProgressRepository } from '@/services/storyProgressRepository.web';
import { StoryPlayScreen } from '@/ui/story-player/StoryPlayScreen';

jest.mock('@/scenes/BibiBellaScene', () => ({ BibiBellaScene: () => null }));
jest.mock('expo-asset', () => ({ Asset: { fromModule: () => ({ uri: '/bundled-story.wav' }) } }));
jest.mock('@/services/storyNarrationAdapter', () => ({ createStoryNarrationAdapter: jest.fn() }));
jest.mock('@/providers/SettingsProvider', () => ({ useSettings: () => ({
  settings: mockSettings, status: 'ready', update: jest.fn(),
}) }));

const globals = new Map(['document', 'window', 'Audio'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
afterEach(async () => {
  await cleanup();
  for (const [key, descriptor] of globals) {
    if (descriptor) Object.defineProperty(globalThis, key, descriptor);
    else Reflect.deleteProperty(globalThis, key);
  }
});

function browserSurface() {
  const listeners = new Map<string, () => void>();
  let focused = true;
  const browser = {
    addEventListener: (type: string, listener: () => void) => { listeners.set(type, listener); },
    removeEventListener: (type: string) => { listeners.delete(type); },
  };
  const document = { ...browser, visibilityState: 'visible', hasFocus: () => focused };
  Object.defineProperty(globalThis, 'window', { configurable: true, value: browser });
  Object.defineProperty(globalThis, 'document', { configurable: true, value: document });
  jest.replaceProperty(Platform, 'OS', 'web');
  return {
    blur: () => listeners.get('blur')?.(),
    focus: () => { focused = true; listeners.get('focus')?.(); },
    loseFocus: () => { focused = false; listeners.get('blur')?.(); },
    hide: () => { document.visibilityState = 'hidden'; listeners.get('visibilitychange')?.(); },
  };
}

function Player() {
  const session = useStorySession();
  return <StoryPlayScreen checkpoint={session.checkpoint} busy={session.busy}
    loading={session.status === 'loading'} error={session.error} active largerText={false} gentleMotion={false}
    onChoose={(id, revision) => { void session.choose(id, revision); }}
    onNext={revision => { void session.next(revision); }} onPause={session.pause} onResume={session.resume}
    onLeave={jest.fn()} onSettings={jest.fn()} onRetry={session.retry} onRestart={session.restart} />;
}

async function openSavedPause(narration?: StoryNarrationAdapter, positionMs = 0) {
  const values = new Map<string, string>();
  const repository = createStoryProgressRepository(() => ({
    getItem: key => values.get(key) ?? null, setItem: (key, value) => { values.set(key, value); },
  }));
  const created = createStoryProgress(bibiBellaStory, 'resume-run');
  const initial = { ...created, checkpoint: { ...created.checkpoint,
    narration: { ...created.checkpoint.narration, positionMs } } };
  await repository.save(initial, null);
  await repository.save(reduceStory(bibiBellaStory, initial, { type: 'pause' })!,
    { runId: initial.checkpoint.runId, revision: 0 });
  const audio: StoryNarrationAdapter = narration ?? {
    play: jest.fn(async () => undefined), pause: () => 0, stop: jest.fn(), getPosition: () => 0,
    setVolume: jest.fn(), subscribe: () => () => undefined, dispose: jest.fn(),
  };
  await render(<SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 844, height: 390 },
    insets: { top: 0, bottom: 0, left: 0, right: 0 } }}>
    <StorySessionProvider repository={repository} createNarration={() => audio}><Player /></StorySessionProvider>
  </SafeAreaProvider>);
  await waitFor(() => expect(screen.getByRole('button', { name: 'Keep playing' })).toBeEnabled());
  return { audio, repository };
}

const settleBrowserEvents = () => new Promise<void>(resolve => setTimeout(resolve, 0));

function browserAudio() {
  const instances: ReturnType<typeof makeMedia>[] = [];
  function makeMedia() {
    const listeners = new Map<string, () => void>();
    const media = { currentTime: 0, paused: true, ended: false, muted: false, volume: 1, loop: false, preload: '',
      play: jest.fn(async () => { media.paused = false; }),
      pause: () => { media.paused = true; }, load: jest.fn(), removeAttribute: jest.fn(),
      addEventListener: (type: string, listener: () => void) => { listeners.set(type, listener); },
      removeEventListener: (type: string) => { listeners.delete(type); },
    };
    return { media, emit: (type: string) => listeners.get(type)?.() };
  }
  Object.defineProperty(globalThis, 'Audio', { configurable: true, value: function () {
    const next = makeMedia(); instances.push(next); return next.media;
  } });
  return instances;
}

test('Keep playing from a saved clip end completes narration without reopening the pause', async () => {
  browserSurface();
  const instances = browserAudio();
  const durationMs = bibiBellaNarration['daisy-garden.intro']!.durationMs;
  const { repository } = await openSavedPause(createStoryNarrationAdapter(), durationMs);
  await fireEvent.press(screen.getByRole('button', { name: 'Keep playing' }));
  const clip = instances[0]!;
  expect(clip.media.currentTime).toBe(durationMs / 1000);
  await act(async () => {
    // Natural HTML media completion dispatches pause before ended.
    clip.media.ended = true; clip.media.paused = true;
    clip.emit('pause'); clip.emit('ended');
    await settleBrowserEvents();
  });
  expect(screen.queryByRole('button', { name: 'Keep playing' })).toBeNull();
  expect(screen.getByRole('button', { name: 'Give a wave' })).toBeEnabled();
  const checkpoint = (await repository.load('bibi-bella'))!.checkpoint;
  expect(checkpoint.paused).toBe(false);
  expect(checkpoint.narration.finished).toBe(true);
  expect(checkpoint.choices).toEqual({});
  await fireEvent.press(screen.getByRole('button', { name: 'Pause story' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Keep playing' }));
  expect(screen.queryByRole('button', { name: 'Keep playing' })).toBeNull();
  expect(instances).toHaveLength(1);
});

test('a real mid-clip browser interruption still saves a pause and resumes at the heard position', async () => {
  browserSurface();
  const instances = browserAudio();
  const { repository } = await openSavedPause(createStoryNarrationAdapter());
  await fireEvent.press(screen.getByRole('button', { name: 'Keep playing' }));
  await act(async () => {
    const clip = instances[0]!;
    clip.media.currentTime = 2.25; clip.media.paused = true; clip.emit('pause');
    await settleBrowserEvents();
  });
  expect(screen.getByRole('button', { name: 'Keep playing' })).toBeEnabled();
  const checkpoint = (await repository.load('bibi-bella'))!.checkpoint;
  expect(checkpoint.paused).toBe(true);
  expect(checkpoint.narration.positionMs).toBe(2250);
  expect(checkpoint.narration.finished).toBe(false);
  await fireEvent.press(screen.getByRole('button', { name: 'Keep playing' }));
  expect(instances[1]!.media.currentTime).toBe(2.25);
  expect(screen.queryByRole('button', { name: 'Keep playing' })).toBeNull();
});

test('Keep playing closes the real session pause and focused modal blur cannot reopen it', async () => {
  const browser = browserSurface();
  const { audio, repository } = await openSavedPause();
  await fireEvent.press(screen.getByRole('button', { name: 'Keep playing' }));
  await act(async () => { browser.blur(); await settleBrowserEvents(); });
  expect(screen.queryByRole('button', { name: 'Keep playing' })).toBeNull();
  expect(screen.getByRole('button', { name: 'Give a wave' })).toBeEnabled();
  expect((await repository.load('bibi-bella'))?.checkpoint.paused).toBe(false);
  expect(audio.play).toHaveBeenCalledTimes(1);
});

test('genuine browser focus loss still pauses, and returning requires Keep playing', async () => {
  const browser = browserSurface();
  const { audio, repository } = await openSavedPause();
  await fireEvent.press(screen.getByRole('button', { name: 'Keep playing' }));
  await act(async () => { browser.loseFocus(); await settleBrowserEvents(); });
  expect(screen.getByRole('button', { name: 'Keep playing' })).toBeEnabled();
  expect((await repository.load('bibi-bella'))?.checkpoint.paused).toBe(true);
  await act(() => browser.focus());
  expect(screen.getByRole('button', { name: 'Keep playing' })).toBeEnabled();
  expect(audio.play).toHaveBeenCalledTimes(1);
  await fireEvent.press(screen.getByRole('button', { name: 'Keep playing' }));
  expect(screen.queryByRole('button', { name: 'Keep playing' })).toBeNull();
  expect(audio.play).toHaveBeenCalledTimes(2);
});

test('a transient blur followed by focus does not queue another pause after Keep playing', async () => {
  const browser = browserSurface();
  const { repository } = await openSavedPause();
  await fireEvent.press(screen.getByRole('button', { name: 'Keep playing' }));
  await act(async () => { browser.loseFocus(); browser.focus(); await settleBrowserEvents(); });
  expect(screen.queryByRole('button', { name: 'Keep playing' })).toBeNull();
  expect(screen.getByRole('button', { name: 'Give a wave' })).toBeEnabled();
  expect((await repository.load('bibi-bella'))?.checkpoint.paused).toBe(false);
});

test('a hidden browser page pauses even if document focus has not updated', async () => {
  const browser = browserSurface();
  await openSavedPause();
  await fireEvent.press(screen.getByRole('button', { name: 'Keep playing' }));
  await act(async () => { browser.hide(); await settleBrowserEvents(); });
  expect(screen.getByRole('button', { name: 'Keep playing' })).toBeEnabled();
});
