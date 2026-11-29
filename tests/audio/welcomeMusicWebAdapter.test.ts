import { afterEach, expect, jest, test } from '@jest/globals';

import { createWelcomeMusicAdapter } from '@/services/welcomeMusicAdapter.web';

jest.mock('expo-asset', () => ({ Asset: { fromModule: () => ({ uri: '/bundled-music.wav' }) } }));
jest.mock('@/content/welcomeMusic', () => ({ welcomeMusic: { source: 12 } }));

const originalAudio = Object.getOwnPropertyDescriptor(globalThis, 'Audio');

function browser() {
  const listeners = new Map<string, () => void>();
  const media = {
    paused: true, muted: false, volume: 1, loop: false, preload: '',
    play: jest.fn(async () => { media.paused = false; }),
    pause: jest.fn(() => { media.paused = true; }),
    load: jest.fn(),
    removeAttribute: jest.fn(),
    addEventListener: (event: string, listener: () => void) => { listeners.set(event, listener); },
    removeEventListener: (event: string) => { listeners.delete(event); },
  };
  const create = jest.fn(function (_source: string) { return media; });
  Object.defineProperty(globalThis, 'Audio', { configurable: true, value: create });
  return { media, create, emit: (event: string) => listeners.get(event)?.() };
}

afterEach(() => {
  if (originalAudio) Object.defineProperty(globalThis, 'Audio', originalAudio);
  else Reflect.deleteProperty(globalThis, 'Audio');
});

test('browser autoplay rejection reaches the caller and retry reuses its loop and position', async () => {
  const { media, create } = browser();
  const adapter = createWelcomeMusicAdapter();
  await adapter.initialize();
  const blocked = new Error('User gesture required');
  blocked.name = 'NotAllowedError';
  media.play.mockRejectedValueOnce(blocked);
  await expect(adapter.play()).rejects.toBe(blocked);
  adapter.pause();
  await adapter.initialize();
  await adapter.play();
  expect(create).toHaveBeenCalledTimes(1);
  expect(create).toHaveBeenCalledWith('/bundled-music.wav');
  expect(media.loop).toBe(true);
  adapter.dispose();
  expect(media.muted).toBe(true);
  expect(media.removeAttribute).toHaveBeenCalledWith('src');
  expect(media.load).toHaveBeenCalledTimes(1);
});

test('a queued old browser pause cannot interrupt a resumed element', async () => {
  const { media, emit } = browser();
  const adapter = createWelcomeMusicAdapter();
  const listener = jest.fn();
  adapter.subscribe(listener);
  await adapter.initialize();
  await adapter.play();
  adapter.pause();
  await adapter.play();
  emit('pause');
  expect(listener).not.toHaveBeenCalled();
  media.paused = true;
  emit('pause');
  expect(listener).toHaveBeenCalledWith({ type: 'interrupted' });
  adapter.dispose();
  emit('pause');
  expect(listener).toHaveBeenCalledTimes(1);
});
