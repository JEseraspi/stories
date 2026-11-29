import { expect, jest, test } from '@jest/globals';

import type { ChildProfile } from '@/game/profile';
import { createProfileCoordinator } from '@/services/profileCoordinator';
import type { ProfileRepository } from '@/services/profileRepository.types';

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<T>((complete, fail) => { resolve = complete; reject = fail; });
  return { promise, resolve, reject };
}

test('rapid different submissions share one selected name and one pending write', async () => {
  const write = deferred<void>();
  const repository: ProfileRepository = { load: jest.fn(async () => null), save: jest.fn(() => write.promise) };
  const coordinator = createProfileCoordinator(repository);
  const first = coordinator.saveNickname('  María  ');
  const duplicate = coordinator.saveNickname('Different name');
  expect(duplicate).toBe(first);
  await Promise.resolve();
  expect(repository.save).toHaveBeenCalledTimes(1);
  expect(repository.save).toHaveBeenCalledWith({ schemaVersion: 1, nickname: 'María' });
  write.resolve();
  expect(await first).toEqual({ schemaVersion: 1, nickname: 'María' });
});

test('loads are coalesced and saving is serialized after the restore', async () => {
  const restore = deferred<ChildProfile | null>();
  const repository: ProfileRepository = { load: jest.fn(() => restore.promise), save: jest.fn(async () => undefined) };
  const coordinator = createProfileCoordinator(repository);
  const first = coordinator.loadProfile();
  expect(coordinator.loadProfile()).toBe(first);
  const save = coordinator.saveNickname('Mia');
  await Promise.resolve();
  expect(repository.save).not.toHaveBeenCalled();
  restore.resolve(null);
  await save;
  expect(repository.load).toHaveBeenCalledTimes(1);
  expect(repository.save).toHaveBeenCalledTimes(1);
});

test('failure releases the queue for a deliberate retry without an unhandled write', async () => {
  const repository: ProfileRepository = {
    load: jest.fn(async () => null),
    save: jest.fn<ProfileRepository['save']>().mockRejectedValueOnce(new Error('Disk full')).mockResolvedValue(undefined),
  };
  const coordinator = createProfileCoordinator(repository);
  await expect(coordinator.saveNickname('Mia')).rejects.toThrow('Disk full');
  await expect(coordinator.saveNickname('Mia')).resolves.toEqual({ schemaVersion: 1, nickname: 'Mia' });
  expect(repository.save).toHaveBeenCalledTimes(2);
});

test('invalid names never reach the storage boundary', async () => {
  const repository: ProfileRepository = { load: jest.fn(async () => null), save: jest.fn(async () => undefined) };
  await expect(createProfileCoordinator(repository).saveNickname(' ')).rejects.toThrow('Invalid nickname');
  expect(repository.save).not.toHaveBeenCalled();
});
