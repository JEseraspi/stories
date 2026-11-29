import { expect, jest, test } from '@jest/globals';

import { DEFAULT_SETTINGS, type Settings } from '@/game/settings';
import { createSettingsCoordinator } from '@/services/settingsCoordinator';
import type { SettingsRepository } from '@/services/settingsRepository.types';

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<T>((complete, fail) => { resolve = complete; reject = fail; });
  return { promise, resolve, reject };
}
async function flush() { for (let count = 0; count < 30; count += 1) await Promise.resolve(); }

test('rapid edits are serialized and the latest snapshot follows an in-flight write', async () => {
  const pending = deferred<void>();
  const repository: SettingsRepository = {
    load: jest.fn(async () => null),
    save: jest.fn<SettingsRepository['save']>().mockReturnValueOnce(pending.promise).mockResolvedValue(undefined),
  };
  const coordinator = createSettingsCoordinator(repository);
  coordinator.load();
  await flush();
  coordinator.update({ volume: 0.2 });
  await flush();
  coordinator.update({ volume: 0.4 });
  coordinator.update({ captions: false });
  expect(repository.save).toHaveBeenCalledTimes(1);
  expect(coordinator.getState()).toMatchObject({ saving: true, settings: { volume: 0.4, captions: false } });
  pending.resolve();
  await flush();
  expect(repository.save).toHaveBeenCalledTimes(2);
  expect(repository.save).toHaveBeenLastCalledWith({ ...DEFAULT_SETTINGS, volume: 0.4, captions: false });
  expect(coordinator.getState()).toMatchObject({ saving: false, error: null });
});

test('a failed save retains all unsaved edits and retry writes their latest values', async () => {
  const pending = deferred<void>();
  const repository: SettingsRepository = {
    load: jest.fn(async () => null),
    save: jest.fn<SettingsRepository['save']>().mockReturnValueOnce(pending.promise).mockResolvedValue(undefined),
  };
  const coordinator = createSettingsCoordinator(repository);
  coordinator.load();
  await flush();
  coordinator.update({ muted: true });
  coordinator.update({ bedtimeMinutes: 10 });
  pending.reject(new Error('Disk full'));
  await flush();
  expect(coordinator.getState()).toMatchObject({ status: 'ready', saving: false, error: 'save', settings: { muted: true, bedtimeMinutes: 10 } });
  coordinator.retry();
  await flush();
  expect(repository.save).toHaveBeenLastCalledWith({ ...DEFAULT_SETTINGS, muted: true, bedtimeMinutes: 10 });
  expect(coordinator.getState().error).toBeNull();
});

test('restore failure blocks edits and defaults so stored data cannot be overwritten', async () => {
  const restored: Settings = { ...DEFAULT_SETTINGS, volume: 0.8 };
  const repository: SettingsRepository = {
    load: jest.fn<SettingsRepository['load']>().mockRejectedValueOnce(new Error('Unavailable')).mockResolvedValue(restored),
    save: jest.fn(async () => undefined),
  };
  const coordinator = createSettingsCoordinator(repository);
  coordinator.load();
  await flush();
  coordinator.update({ muted: true });
  coordinator.restoreDefaults();
  expect(repository.save).not.toHaveBeenCalled();
  expect(coordinator.getState()).toMatchObject({ status: 'error', error: 'load' });
  coordinator.retry();
  await flush();
  expect(coordinator.getState().settings.volume).toBe(0.8);
  coordinator.restoreDefaults();
  await flush();
  expect(repository.save).toHaveBeenCalledWith(DEFAULT_SETTINGS);
});

test('defaults restore does not write on a first launch and disposal ignores stale restoration', async () => {
  const pending = deferred<Settings | null>();
  const repository: SettingsRepository = { load: jest.fn(() => pending.promise), save: jest.fn(async () => undefined) };
  const coordinator = createSettingsCoordinator(repository);
  const listener = jest.fn();
  coordinator.subscribe(listener);
  coordinator.load();
  await flush();
  coordinator.dispose();
  const calls = listener.mock.calls.length;
  pending.resolve({ ...DEFAULT_SETTINGS, muted: true });
  await flush();
  expect(listener).toHaveBeenCalledTimes(calls);
  expect(repository.save).not.toHaveBeenCalled();
});
