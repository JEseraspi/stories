import type { SQLiteDatabase } from 'expo-sqlite';

import { decodeSettings, decodeSettingsJson, type Settings } from '@/game/settings';

import type { SettingsRepository } from './settingsRepository.types';

type OpenDatabase = () => Promise<SQLiteDatabase>;
const openSettingsDatabase: OpenDatabase = async () => {
  const { openDatabaseAsync } = await import('expo-sqlite');
  return openDatabaseAsync('moonlit-tales-settings.db');
};

/** Independent from the profile so restoring preferences never changes a nickname. */
export function createSettingsRepository(openDatabase: OpenDatabase = openSettingsDatabase): SettingsRepository {
  let opening: Promise<SQLiteDatabase> | null = null;
  const database = () => {
    if (opening) return opening;
    const attempt = (async () => {
      const db = await openDatabase();
      try {
        const version = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
        if (!version || !Number.isInteger(version.user_version) || version.user_version < 0 || version.user_version > 1) {
          throw new Error('Unsupported settings database version');
        }
        if (version.user_version === 0) {
          await db.withExclusiveTransactionAsync(async transaction => {
            await transaction.execAsync('CREATE TABLE IF NOT EXISTS app_settings (id INTEGER PRIMARY KEY CHECK (id = 1), settings_json TEXT NOT NULL)');
            await transaction.execAsync('PRAGMA user_version = 1');
          });
        }
        return db;
      } catch (error) {
        await db.closeAsync().catch(() => undefined);
        throw error;
      }
    })();
    opening = attempt;
    void attempt.catch(() => { if (opening === attempt) opening = null; });
    return attempt;
  };

  return {
    async load() {
      const db = await database();
      const row = await db.getFirstAsync<{ settings_json: string }>('SELECT settings_json FROM app_settings WHERE id = 1');
      return row ? decodeSettingsJson(row.settings_json) : null;
    },
    async save(settings: Settings) {
      const validated = decodeSettings(settings);
      const db = await database();
      await db.withExclusiveTransactionAsync(async transaction => {
        const current = await transaction.getFirstAsync<{ settings_json: string }>('SELECT settings_json FROM app_settings WHERE id = 1');
        if (current) decodeSettingsJson(current.settings_json);
        await transaction.runAsync('INSERT INTO app_settings (id, settings_json) VALUES (1, ?) ON CONFLICT (id) DO UPDATE SET settings_json = excluded.settings_json', JSON.stringify(validated));
      });
    },
  };
}

export const settingsRepository = createSettingsRepository();
