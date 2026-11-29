import { afterEach, expect, jest, test } from '@jest/globals';
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer, type AudioStatus } from 'expo-audio';

import { createWelcomeMusicAdapter } from '@/services/welcomeMusicAdapter';

jest.mock('expo-audio', () => ({
  createAudioPlayer: jest.fn(),
  setAudioModeAsync: jest.fn(async () => {}),
}));
jest.mock('@/content/welcomeMusic', () => ({ welcomeMusic: { source: 12 } }));

const create = jest.mocked(createAudioPlayer);

function nativePlayer() {
  let listener: ((status: AudioStatus) => void) | undefined;
  const calls: string[] = [];
  let muted = false;
  let volume = 1;
  const player = {
    get muted() { return muted; },
    set muted(value) { muted = value; calls.push(`muted:${value}`); },
    get volume() { return volume; },
    set volume(value) { volume = value; calls.push(`volume:${value}`); },
    playing: false,
    loop: false,
    currentTime: 23.5,
    play: jest.fn(() => { calls.push('play'); }),
    pause: jest.fn(() => { calls.push('pause'); }),
    remove: jest.fn(() => { calls.push('remove'); }),
    release: jest.fn(() => { calls.push('release'); }),
    seekTo: jest.fn(async (_position: number) => {}),
    addListener: jest.fn((_name: string, next: (status: AudioStatus) => void) => {
      listener = next;
      return { remove: () => { calls.push('unsubscribe'); listener = undefined; } };
    }),
  };
  return {
    player, calls,
    capture: () => listener,
    emit(status: Partial<AudioStatus>) {
      listener?.({ playing: false, isLoaded: true, isBuffering: false, didJustFinish: false, error: null, ...status } as AudioStatus);
    },
  };
}

afterEach(() => { create.mockReset(); });

test('native stop mutes before release; explicit resume restores position with one replacement', async () => {
  const first = nativePlayer();
  const second = nativePlayer();
  create.mockReturnValueOnce(first.player as unknown as AudioPlayer).mockReturnValueOnce(second.player as unknown as AudioPlayer);
  const adapter = createWelcomeMusicAdapter();
  await adapter.initialize();
  expect(setAudioModeAsync).toHaveBeenCalledWith(expect.objectContaining({ shouldPlayInBackground: false, interruptionMode: 'doNotMix', allowsRecording: false }));
  expect(first.player.loop).toBe(true);
  const started = adapter.play();
  first.emit({ playing: true });
  await started;
  adapter.setVolume(0.3);
  first.calls.length = 0;
  adapter.pause();
  expect(first.calls).toEqual(['unsubscribe', 'muted:true', 'volume:0', 'pause', 'remove', 'release']);
  expect(first.player.muted).toBe(true);
  await adapter.initialize();
  expect(second.player.seekTo).toHaveBeenCalledWith(23.5);
  expect(create).toHaveBeenCalledTimes(2);
  adapter.dispose();
  expect(second.player.release).toHaveBeenCalledTimes(1);
  adapter.dispose();
  expect(second.player.release).toHaveBeenCalledTimes(1);
});

test('only genuine stopped playback or media resets interrupt; loading and loop boundaries do not', async () => {
  const native = nativePlayer();
  create.mockReturnValue(native.player as unknown as AudioPlayer);
  const adapter = createWelcomeMusicAdapter();
  const listener = jest.fn();
  adapter.subscribe(listener);
  await adapter.initialize();
  const playing = adapter.play();
  native.emit({ playing: false });
  expect(listener).not.toHaveBeenCalled();
  native.emit({ playing: true });
  await playing;
  native.emit({ playing: false, isBuffering: true });
  native.emit({ playing: false, didJustFinish: true });
  expect(listener).not.toHaveBeenCalled();
  native.emit({ playing: false });
  expect(listener).toHaveBeenLastCalledWith({ type: 'interrupted' });
  native.emit({ playing: true, mediaServicesDidReset: true });
  expect(listener).toHaveBeenCalledTimes(2);
  adapter.dispose();
  native.emit({ playing: true });
  expect(listener).toHaveBeenCalledTimes(2);
});

test('disposing pending native preparation cannot create a late player', async () => {
  const adapter = createWelcomeMusicAdapter();
  const initialized = adapter.initialize();
  adapter.dispose();
  await expect(initialized).rejects.toThrow('cancelled');
  expect(create).not.toHaveBeenCalled();
});

test('a pending native play is cancelled and detached before disposal', async () => {
  const native = nativePlayer();
  create.mockReturnValue(native.player as unknown as AudioPlayer);
  const adapter = createWelcomeMusicAdapter();
  await adapter.initialize();
  const started = adapter.play();
  adapter.pause();
  await expect(started).rejects.toThrow('cancelled');
  native.emit({ playing: true });
  expect(native.player.release).toHaveBeenCalledTimes(1);
  adapter.dispose();
  expect(native.player.release).toHaveBeenCalledTimes(1);
});

test('a queued callback from a released native instance cannot interrupt its replacement', async () => {
  const previous = nativePlayer();
  const replacement = nativePlayer();
  create.mockReturnValueOnce(previous.player as unknown as AudioPlayer).mockReturnValueOnce(replacement.player as unknown as AudioPlayer);
  const adapter = createWelcomeMusicAdapter();
  const listener = jest.fn();
  adapter.subscribe(listener);
  await adapter.initialize();
  const queued = previous.capture();
  adapter.pause();
  await adapter.initialize();
  const started = adapter.play();
  replacement.emit({ playing: true });
  await started;
  queued?.({ error: 'old decoder failed', mediaServicesDidReset: true } as AudioStatus);
  expect(listener).not.toHaveBeenCalled();
  adapter.dispose();
});
