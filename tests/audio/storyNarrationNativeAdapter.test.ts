import { afterEach, expect, jest, test } from '@jest/globals';
import { createAudioPlayer, type AudioPlayer, type AudioStatus } from 'expo-audio';

import { createStoryNarrationAdapter } from '@/services/storyNarrationAdapter';

jest.mock('expo-audio', () => ({ createAudioPlayer: jest.fn(), setAudioModeAsync: jest.fn(async () => {}) }));
jest.mock('@/content/bibiBellaAudio', () => ({ bibiBellaNarration: {} }));

const create = jest.mocked(createAudioPlayer);
const clips = { intro: { source: 21, text: 'Hello, friend.', durationMs: 5000, voiceId: 'kokoro-heart-en-us' as const } };

function nativePlayer() {
  let listener: ((status: AudioStatus) => void) | undefined;
  const calls: string[] = [];
  let muted = false;
  let volume = 1;
  const player = {
    get muted() { return muted; }, set muted(value) { muted = value; calls.push(`muted:${value}`); },
    get volume() { return volume; }, set volume(value) { volume = value; calls.push(`volume:${value}`); },
    currentTime: 1.75, playing: false, loop: false,
    play: jest.fn(() => {}), pause: jest.fn(() => { calls.push('pause'); }),
    remove: jest.fn(() => { calls.push('remove'); }), release: jest.fn(() => { calls.push('release'); }),
    seekTo: jest.fn(async (_seconds: number) => {}),
    addListener: jest.fn((_name: string, next: (status: AudioStatus) => void) => {
      listener = next; return { remove() { calls.push('unsubscribe'); listener = undefined; } };
    }),
  };
  return { player, calls, capture: () => listener,
    emit: (status: Partial<AudioStatus>) => listener?.({ isLoaded: true, isBuffering: false,
      playing: false, didJustFinish: false, error: null, ...status } as AudioStatus) };
}

async function prepare() { await Promise.resolve(); await Promise.resolve(); await Promise.resolve(); }
afterEach(() => { create.mockReset(); });

test('native narration startup and ending are separate, tokened signals; duplicate endings are ignored', async () => {
  const native = nativePlayer(); create.mockReturnValue(native.player as unknown as AudioPlayer);
  const adapter = createStoryNarrationAdapter(clips);
  const listener = jest.fn(); adapter.subscribe(listener);
  const started = adapter.play('intro', 'run:1'); await prepare();
  native.emit({ playing: true }); await started;
  expect(listener).not.toHaveBeenCalled();
  native.emit({ didJustFinish: true }); native.emit({ didJustFinish: true });
  expect(listener).toHaveBeenCalledTimes(1);
  expect(listener).toHaveBeenCalledWith({ type: 'ended', clipId: 'intro', token: 'run:1' });
  adapter.dispose();
});

test('pause samples position and silences/releases before a saved explicit resume', async () => {
  const native = nativePlayer(); create.mockReturnValue(native.player as unknown as AudioPlayer);
  const adapter = createStoryNarrationAdapter(clips);
  const started = adapter.play('intro', 'run:1', 1200); await prepare();
  native.emit({ playing: true }); await started;
  expect(native.player.seekTo).toHaveBeenCalledWith(1.2);
  expect(adapter.getPosition()).toBe(1750);
  native.calls.length = 0;
  expect(adapter.pause()).toBe(1750);
  expect(native.calls).toEqual(['unsubscribe', 'muted:true', 'volume:0', 'pause', 'remove', 'release']);
  expect(adapter.getPosition()).toBe(0);
  adapter.dispose();
  expect(native.player.release).toHaveBeenCalledTimes(1);
});

test('queued callbacks from released speech cannot end or interrupt replacement playback', async () => {
  const old = nativePlayer(); const next = nativePlayer();
  create.mockReturnValueOnce(old.player as unknown as AudioPlayer).mockReturnValueOnce(next.player as unknown as AudioPlayer);
  const adapter = createStoryNarrationAdapter(clips);
  const listener = jest.fn(); adapter.subscribe(listener);
  const first = adapter.play('intro', 'old'); await prepare(); old.emit({ playing: true }); await first;
  const queued = old.capture();
  const second = adapter.play('intro', 'new'); await prepare(); next.emit({ playing: true }); await second;
  queued?.({ didJustFinish: true, error: 'old failure' } as AudioStatus);
  expect(listener).not.toHaveBeenCalled();
  next.emit({ playing: false });
  expect(listener).toHaveBeenCalledWith({ type: 'interrupted', clipId: 'intro', token: 'new' });
  adapter.dispose();
});

test('cancelling pending native preparation cannot create a late player', async () => {
  const adapter = createStoryNarrationAdapter(clips);
  const started = adapter.play('intro', 'run:1'); adapter.stop();
  await expect(started).rejects.toThrow('cancelled');
  expect(create).not.toHaveBeenCalled();
  await expect(adapter.play('absent', 'run:2')).rejects.toThrow('Missing bundled narration');
  adapter.dispose();
});

test('decoder errors reject startup and reach the current session without false playback success', async () => {
  const native = nativePlayer(); create.mockReturnValue(native.player as unknown as AudioPlayer);
  const adapter = createStoryNarrationAdapter(clips); const listener = jest.fn(); adapter.subscribe(listener);
  const started = adapter.play('intro', 'run:1'); await prepare(); native.emit({ error: 'Bad decoder' });
  await expect(started).rejects.toThrow('Bad decoder');
  expect(listener).toHaveBeenCalledWith({ type: 'error', clipId: 'intro', token: 'run:1' });
  adapter.dispose();
});
