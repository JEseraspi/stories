import { expect, jest, test } from '@jest/globals';

import { DEFAULT_SETTINGS } from '@/game/settings';
import { createSettingsRepository, SETTINGS_STORAGE_KEY } from '@/services/settingsRepository.web';

function fixture() {
  const records = new Map<string, string>();
  const storage = { getItem: (key: string) => records.get(key) ?? null, setItem: jest.fn((key: string, value: string) => { records.set(key, value); }) };
  return { records, storage, repository: createSettingsRepository(() => storage) };
}

test('browser settings persist independently from the child profile', async () => {
  const { records, repository } = fixture();
  records.set('moonlit-tales.child-profile', '{"schemaVersion":1,"nickname":"Mia"}');
  expect(await repository.load()).toBeNull();
  await repository.save({ ...DEFAULT_SETTINGS, muted: true });
  expect(await repository.load()).toEqual({ ...DEFAULT_SETTINGS, muted: true });
  await repository.save({ ...DEFAULT_SETTINGS });
  expect(records.get('moonlit-tales.child-profile')).toBe('{"schemaVersion":1,"nickname":"Mia"}');
});

test.each(['{broken', JSON.stringify({ ...DEFAULT_SETTINGS, schemaVersion: 2 }), JSON.stringify({ ...DEFAULT_SETTINGS, volume: 5 })])('bad browser bytes survive restore and write attempts', async raw => {
  const { records, repository, storage } = fixture();
  records.set(SETTINGS_STORAGE_KEY, raw);
  await expect(repository.load()).rejects.toThrow();
  await expect(repository.save({ ...DEFAULT_SETTINGS })).rejects.toThrow();
  expect(storage.setItem).not.toHaveBeenCalled();
  expect(records.get(SETTINGS_STORAGE_KEY)).toBe(raw);
});
