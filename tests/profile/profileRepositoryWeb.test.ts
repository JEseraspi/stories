import { expect, jest, test } from '@jest/globals';

import { createProfileRepository, PROFILE_STORAGE_KEY } from '@/services/profileRepository.web';

function storageWith(initial: string | null = null) {
  const values = new Map<string, string>();
  if (initial !== null) values.set(PROFILE_STORAGE_KEY, initial);
  return {
    getItem: jest.fn((key: string) => values.get(key) ?? null),
    setItem: jest.fn((key: string, value: string) => { values.set(key, value); }),
  };
}

test('a fresh profile survives repository recreation using the browser storage adapter', async () => {
  const storage = storageWith();
  const repository = createProfileRepository(() => storage);
  expect(await repository.load()).toBeNull();
  await repository.save({ schemaVersion: 1, nickname: 'María-José' });
  expect(await createProfileRepository(() => storage).load()).toEqual({ schemaVersion: 1, nickname: 'María-José' });
});

test.each(['{broken', '{"schemaVersion":2,"nickname":"Mia"}', '{"schemaVersion":1,"nickname":""}'])('corrupt/future storage is retained when restore or save fails', async value => {
  const storage = storageWith(value);
  const repository = createProfileRepository(() => storage);
  await expect(repository.load()).rejects.toThrow();
  await expect(repository.save({ schemaVersion: 1, nickname: 'Mia' })).rejects.toThrow();
  expect(storage.setItem).not.toHaveBeenCalled();
  expect(storage.getItem(PROFILE_STORAGE_KEY)).toBe(value);
});

test('unavailable browser storage surfaces an actionable failure and later retries', async () => {
  const storage = storageWith();
  let denied = true;
  const repository = createProfileRepository(() => {
    if (denied) throw new Error('Storage unavailable');
    return storage;
  });
  await expect(repository.load()).rejects.toThrow('Storage unavailable');
  denied = false;
  expect(await repository.load()).toBeNull();
});
