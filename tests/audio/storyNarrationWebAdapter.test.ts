import { afterEach, expect, jest, test } from '@jest/globals';

import { createStoryNarrationAdapter } from '@/services/storyNarrationAdapter.web';

jest.mock('expo-asset', () => ({ Asset: { fromModule: () => ({ uri: '/bundled-story.wav' }) } }));
jest.mock('@/content/bibiBellaAudio', () => ({ bibiBellaNarration: {} }));

const originalAudio = Object.getOwnPropertyDescriptor(globalThis, 'Audio');
const clips = { intro: { source: 21, text: 'Hello, friend.', durationMs: 5000, voiceId: 'kokoro-heart-en-us' as const } };

function browser(options: { rejectFirst?: Error; pendingFirst?: Promise<void> } = {}) {
  const instances: ReturnType<typeof makeMedia>[] = [];
  function makeMedia() {
    const listeners = new Map<string, () => void>();
    const media = { currentTime: 0, paused: true, ended: false, muted: false, volume: 1, loop: false, preload: '',
      play: jest.fn(async () => { media.paused = false; }),
      pause: jest.fn(() => { media.paused = true; }), load: jest.fn(), removeAttribute: jest.fn(),
      addEventListener: (event: string, listener: () => void) => { listeners.set(event, listener); },
      removeEventListener: (event: string) => { listeners.delete(event); } };
    if (instances.length === 0 && options.rejectFirst) media.play.mockRejectedValueOnce(options.rejectFirst);
    if (instances.length === 0 && options.pendingFirst) media.play.mockImplementationOnce(() => options.pendingFirst!);
    return { media, emit: (event: string) => listeners.get(event)?.(), capture: (event: string) => listeners.get(event) };
  }
  const create = jest.fn(function (_source: string) {
    const next = makeMedia(); instances.push(next); return next.media;
  });
  Object.defineProperty(globalThis, 'Audio', { configurable: true, value: create });
  return { create, instances };
}
afterEach(() => {
  if (originalAudio) Object.defineProperty(globalThis, 'Audio', originalAudio);
  else Reflect.deleteProperty(globalThis, 'Audio');
});

test('browser autoplay rejection reaches caller and explicit retry starts a fresh local clip', async () => {
  const blocked = new Error('User gesture required'); blocked.name = 'NotAllowedError';
  const { instances, create } = browser({ rejectFirst: blocked });
  const adapter = createStoryNarrationAdapter(clips);
  await expect(adapter.play('intro', 'first')).rejects.toBe(blocked);
  const second = adapter.play('intro', 'second', 1500); await second;
  expect(create).toHaveBeenNthCalledWith(2, '/bundled-story.wav');
  expect(instances[0]!.media.muted).toBe(true);
  expect(instances[0]!.media.removeAttribute).toHaveBeenCalledWith('src');
  expect(instances[1]!.media.currentTime).toBe(1.5);
  adapter.dispose();
});

test('a browser play promise resolving after stop cannot report successful startup', async () => {
  let resolvePlay!: () => void;
  const pending = new Promise<void>(resolve => { resolvePlay = resolve; });
  const { instances } = browser({ pendingFirst: pending }); const adapter = createStoryNarrationAdapter(clips);
  const started = adapter.play('intro', 'cancelled'); adapter.stop(); resolvePlay();
  await expect(started).rejects.toThrow('cancelled');
  expect(instances[0]!.media.muted).toBe(true);
  adapter.dispose();
});

test('browser pause preserves the position and stale endings cannot finish a new token', async () => {
  const { instances } = browser(); const adapter = createStoryNarrationAdapter(clips);
  const listener = jest.fn(); adapter.subscribe(listener);
  await adapter.play('intro', 'old'); const old = instances[0]!; const queued = old.capture('ended');
  old.media.currentTime = 2.25; expect(adapter.getPosition()).toBe(2250); expect(adapter.pause()).toBe(2250);
  await adapter.play('intro', 'new', 2250); queued?.();
  expect(listener).not.toHaveBeenCalled();
  const next = instances[1]!; next.emit('ended'); next.emit('ended');
  expect(listener).toHaveBeenCalledTimes(1);
  expect(listener).toHaveBeenCalledWith({ type: 'ended', clipId: 'intro', token: 'new' });
  adapter.dispose();
});

test('browser interruption and decoder failure carry the active clip token', async () => {
  const { instances } = browser(); const adapter = createStoryNarrationAdapter(clips);
  const listener = jest.fn(); adapter.subscribe(listener);
  await adapter.play('intro', 'active'); const next = instances[0]!;
  next.media.currentTime = 2.25; next.media.paused = true; next.emit('pause'); next.emit('error');
  expect(listener).toHaveBeenNthCalledWith(1, { type: 'interrupted', clipId: 'intro', token: 'active' });
  expect(listener).toHaveBeenNthCalledWith(2, { type: 'error', clipId: 'intro', token: 'active' });
  adapter.dispose(); next.emit('ended'); expect(listener).toHaveBeenCalledTimes(2);
});

test('natural browser completion emits only ended when pause arrives first', async () => {
  const { instances } = browser(); const adapter = createStoryNarrationAdapter(clips);
  const listener = jest.fn(); adapter.subscribe(listener);
  await adapter.play('intro', 'finished'); const next = instances[0]!;
  // The browser sets ended and paused, then dispatches pause before ended.
  next.media.currentTime = 5; next.media.ended = true; next.media.paused = true;
  next.emit('pause');
  expect(listener).not.toHaveBeenCalled();
  next.emit('ended'); next.emit('pause'); next.emit('ended');
  expect(listener).toHaveBeenCalledTimes(1);
  expect(listener).toHaveBeenCalledWith({ type: 'ended', clipId: 'intro', token: 'finished' });
  adapter.dispose();
});

test('unknown clips and disposed adapters never create browser audio', async () => {
  const { create } = browser(); const adapter = createStoryNarrationAdapter(clips);
  await expect(adapter.play('missing', 'a')).rejects.toThrow('Missing bundled narration');
  adapter.dispose(); await expect(adapter.play('intro', 'b')).rejects.toThrow('cancelled');
  expect(create).not.toHaveBeenCalled();
});
