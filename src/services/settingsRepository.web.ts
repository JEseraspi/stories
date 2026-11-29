import { decodeSettings, decodeSettingsJson, type Settings } from '@/game/settings';

import type { SettingsRepository } from './settingsRepository.types';

export const SETTINGS_STORAGE_KEY = 'moonlit-tales.settings';
type SettingsStorage = Pick<Storage, 'getItem' | 'setItem'>;

export function createSettingsRepository(getStorage: () => SettingsStorage = () => globalThis.localStorage): SettingsRepository {
  return {
    async load() {
      const value = getStorage().getItem(SETTINGS_STORAGE_KEY);
      return value === null ? null : decodeSettingsJson(value);
    },
    async save(settings: Settings) {
      const validated = decodeSettings(settings);
      const storage = getStorage();
      const current = storage.getItem(SETTINGS_STORAGE_KEY);
      if (current !== null) decodeSettingsJson(current);
      storage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(validated));
    },
  };
}

export const settingsRepository = createSettingsRepository();
