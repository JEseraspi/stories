import { afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals';

import type { WelcomeMusicAdapter, WelcomeMusicEvent } from '@/services/welcomeMusic.types';
import { createWelcomeMusicCoordinator } from '@/services/welcomeMusicCoordinator';

function deferred() {
  let resolve!: () => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<void>((complete, fail) => { resolve = complete; reject = fail; });
  return { promise, resolve, reject };
}

function fixture() {
  let listener: ((event: WelcomeMusicEvent) => void) | undefined;
  const adapter = {
    initialize: jest.fn<WelcomeMusicAdapter['initialize']>(async () => {}),
    play: jest.fn<WelcomeMusicAdapter['play']>(async () => {}),
    pause: jest.fn<WelcomeMusicAdapter['pause']>(),
    setVolume: jest.fn<WelcomeMusicAdapter['setVolume']>(),
    subscribe: jest.fn((next: (event: WelcomeMusicEvent) => void) => {
      listener = next;
      return () => { listener = undefined; };
    }),
    dispose: jest.fn<WelcomeMusicAdapter['dispose']>(),
  };
  const coordinator = createWelcomeMusicCoordinator(adapter);
  return { adapter, coordinator, emit: (event: WelcomeMusicEvent) => listener?.(event) };
}

async function flush() { for (let count = 0; count < 12; count += 1) await Promise.resolve(); }

beforeEach(() => { jest.useFakeTimers(); });
afterEach(() => { jest.useRealTimers(); });

describe('welcome music commands', () => {
  test('initial activation plays once and fades up; repeated Name/Home activation preserves the player', async () => {
    const { adapter, coordinator } = fixture();
    coordinator.setWelcomeActive(true);
    coordinator.setWelcomeActive(true);
    await flush();
    expect(adapter.initialize).toHaveBeenCalledTimes(1);
    expect(adapter.play).toHaveBeenCalledTimes(1);
    expect(coordinator.getState().status).toBe('playing');
    expect(adapter.setVolume).toHaveBeenLastCalledWith(0);
    jest.advanceTimersByTime(600);
    expect(adapter.setVolume).toHaveBeenLastCalledWith(0.15);
    jest.advanceTimersByTime(600);
    expect(adapter.setVolume).toHaveBeenLastCalledWith(0.3);
    coordinator.setWelcomeActive(true);
    expect(adapter.pause).not.toHaveBeenCalled();
    coordinator.dispose();
  });

  test('mute is immediate and cancels the fade; explicit unmute alone starts again', async () => {
    const { adapter, coordinator } = fixture();
    coordinator.setWelcomeActive(true);
    await flush();
    jest.advanceTimersByTime(300);
    coordinator.toggleMusic();
    expect(coordinator.getState().status).toBe('muted');
    expect(adapter.pause).toHaveBeenCalledTimes(1);
    const calls = adapter.setVolume.mock.calls.length;
    jest.advanceTimersByTime(3000);
    expect(adapter.setVolume).toHaveBeenCalledTimes(calls);
    expect(adapter.setVolume).toHaveBeenLastCalledWith(0);
    coordinator.setWelcomeActive(true);
    expect(adapter.play).toHaveBeenCalledTimes(1);
    coordinator.toggleMusic();
    await flush();
    expect(adapter.play).toHaveBeenCalledTimes(2);
    expect(coordinator.getState().status).toBe('playing');
    coordinator.dispose();
  });

  test.each(['setup', 'play'] as const)('the icon can cancel pending %s and stale completion stays muted', async stage => {
    const { adapter, coordinator } = fixture();
    const pending = deferred();
    if (stage === 'setup') adapter.initialize.mockReturnValueOnce(pending.promise);
    else adapter.play.mockReturnValueOnce(pending.promise);
    coordinator.setWelcomeActive(true);
    await flush();
    expect(coordinator.getState().status).toBe('loading');
    coordinator.toggleMusic();
    expect(coordinator.getState().status).toBe('muted');
    expect(adapter.pause).toHaveBeenCalledTimes(1);
    pending.resolve();
    await flush();
    jest.advanceTimersByTime(2000);
    expect(coordinator.getState().status).toBe('muted');
    expect(adapter.setVolume).toHaveBeenLastCalledWith(0);
    if (stage === 'setup') expect(adapter.play).not.toHaveBeenCalled();
    coordinator.toggleMusic();
    await flush();
    expect(coordinator.getState().status).toBe('playing');
    coordinator.dispose();
  });

  test('background, interrupted playback, and route returns require explicit resume', async () => {
    const { adapter, coordinator, emit } = fixture();
    coordinator.setWelcomeActive(true);
    await flush();
    coordinator.setForeground(false);
    coordinator.setForeground(true);
    await flush();
    expect(coordinator.getState().status).toBe('paused');
    expect(adapter.play).toHaveBeenCalledTimes(1);
    coordinator.toggleMusic();
    await flush();
    emit({ type: 'interrupted' });
    expect(coordinator.getState().status).toBe('paused');
    coordinator.toggleMusic();
    await flush();
    coordinator.setWelcomeActive(false);
    coordinator.setWelcomeActive(true);
    await flush();
    expect(adapter.play).toHaveBeenCalledTimes(3);
    expect(coordinator.getState().status).toBe('paused');
    coordinator.dispose();
  });

  test('Goodnight fades out and resting return cannot restart or inherit an obsolete fade', async () => {
    const { adapter, coordinator } = fixture();
    coordinator.setWelcomeActive(true);
    await flush();
    jest.advanceTimersByTime(1200);
    coordinator.setResting(true);
    expect(coordinator.getState()).toEqual({ status: 'paused', resting: true });
    jest.advanceTimersByTime(750);
    expect(adapter.setVolume).toHaveBeenLastCalledWith(0.15);
    expect(adapter.pause).not.toHaveBeenCalled();
    coordinator.toggleMusic();
    coordinator.setResting(false);
    expect(adapter.pause).toHaveBeenCalledTimes(1);
    coordinator.toggleMusic();
    await flush();
    jest.advanceTimersByTime(2000);
    expect(adapter.pause).toHaveBeenCalledTimes(1);
    expect(coordinator.getState()).toEqual({ status: 'playing', resting: false });
    expect(adapter.setVolume).toHaveBeenLastCalledWith(0.3);
    coordinator.setResting(true);
    jest.advanceTimersByTime(1500);
    expect(adapter.pause).toHaveBeenCalledTimes(2);
    expect(adapter.setVolume).toHaveBeenLastCalledWith(0);
    coordinator.dispose();
  });

  test('a route change cancels pending setup before it can play', async () => {
    const { adapter, coordinator } = fixture();
    const setup = deferred();
    adapter.initialize.mockReturnValueOnce(setup.promise);
    coordinator.setWelcomeActive(true);
    await flush();
    coordinator.setWelcomeActive(false);
    setup.resolve();
    await flush();
    expect(adapter.play).not.toHaveBeenCalled();
    expect(coordinator.getState().status).toBe('paused');
    coordinator.dispose();
  });

  test('volume changes cancel an old fade and never start paused playback', async () => {
    const { adapter, coordinator, emit } = fixture();
    coordinator.setVolume(0.2);
    coordinator.setWelcomeActive(true);
    await flush();
    jest.advanceTimersByTime(300);
    coordinator.setVolume(0.6);
    jest.advanceTimersByTime(1500);
    expect(adapter.setVolume).toHaveBeenLastCalledWith(0.6);
    expect(adapter.play).toHaveBeenCalledTimes(1);
    emit({ type: 'interrupted' });
    coordinator.setVolume(0.1);
    expect(adapter.setVolume).toHaveBeenLastCalledWith(0);
    expect(adapter.play).toHaveBeenCalledTimes(1);
    coordinator.dispose();
  });

  test('saved mute blocks initial playback and interruptions cancel a pending unmute resume', async () => {
    const { adapter, coordinator, emit } = fixture();
    coordinator.setMuted(true);
    coordinator.setWelcomeActive(true);
    await flush();
    expect(adapter.play).not.toHaveBeenCalled();
    coordinator.setMuted(false);
    await flush();
    expect(adapter.play).toHaveBeenCalledTimes(1);
    coordinator.setMuted(true);
    emit({ type: 'interrupted' });
    coordinator.setMuted(false);
    await flush();
    expect(coordinator.getState().status).toBe('paused');
    expect(adapter.play).toHaveBeenCalledTimes(1);
    coordinator.toggleMusic();
    await flush();
    expect(adapter.play).toHaveBeenCalledTimes(2);
    coordinator.dispose();
  });

  test('changing level while resting preserves the fade and never leaves audible playback', async () => {
    const { adapter, coordinator } = fixture();
    coordinator.setWelcomeActive(true);
    await flush();
    jest.advanceTimersByTime(1200);
    coordinator.setResting(true);
    coordinator.setVolume(0.8);
    jest.advanceTimersByTime(1500);
    expect(adapter.setVolume).toHaveBeenLastCalledWith(0);
    expect(adapter.pause).toHaveBeenCalledTimes(1);
    coordinator.dispose();
  });

  test('late play resolution cannot publish playing or start a fade after interruption', async () => {
    const { adapter, coordinator } = fixture();
    const playback = deferred();
    adapter.play.mockReturnValueOnce(playback.promise);
    coordinator.setWelcomeActive(true);
    await flush();
    coordinator.setForeground(false);
    playback.resolve();
    await flush();
    jest.advanceTimersByTime(2000);
    expect(coordinator.getState().status).toBe('paused');
    expect(adapter.setVolume).toHaveBeenLastCalledWith(0);
    coordinator.dispose();
  });

  test('autoplay rejection is paused and a failed retry is recoverable', async () => {
    const { adapter, coordinator } = fixture();
    const blocked = new Error('User interaction required');
    blocked.name = 'NotAllowedError';
    adapter.play.mockRejectedValueOnce(blocked).mockRejectedValueOnce(new Error('Decode failed'));
    coordinator.setWelcomeActive(true);
    await flush();
    expect(coordinator.getState().status).toBe('paused');
    coordinator.toggleMusic();
    await flush();
    expect(coordinator.getState().status).toBe('error');
    coordinator.toggleMusic();
    await flush();
    expect(coordinator.getState().status).toBe('playing');
    coordinator.dispose();
  });

  test('disposal removes subscriptions and invalidates pending setup, playback, and fade work', async () => {
    for (const stage of ['setup', 'play', 'fade'] as const) {
      const { adapter, coordinator, emit } = fixture();
      const pending = deferred();
      if (stage === 'setup') adapter.initialize.mockReturnValueOnce(pending.promise);
      if (stage === 'play') adapter.play.mockReturnValueOnce(pending.promise);
      const listener = jest.fn();
      coordinator.subscribe(listener);
      coordinator.setWelcomeActive(true);
      await flush();
      coordinator.dispose();
      const calls = listener.mock.calls.length;
      pending.resolve();
      emit({ type: 'error' });
      coordinator.toggleMusic();
      await flush();
      jest.advanceTimersByTime(5000);
      expect(listener).toHaveBeenCalledTimes(calls);
      expect(adapter.dispose).toHaveBeenCalledTimes(1);
      if (stage === 'setup') expect(adapter.play).not.toHaveBeenCalled();
    }
  });
});
