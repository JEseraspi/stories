import type { SQLiteDatabase } from 'expo-sqlite';

import type { ChildProfile } from '@/game/profile';

import { decodeProfile, decodeProfileJson, type ProfileRepository } from './profileRepository.types';

type OpenDatabase = () => Promise<SQLiteDatabase>;
const openProfileDatabase: OpenDatabase = async () => {
  const { openDatabaseAsync } = await import('expo-sqlite');
  return openDatabaseAsync('moonlit-tales-profile.db');
};

/** Dedicated, versioned local profile storage; the story database is independent. */
export function createProfileRepository(openDatabase: OpenDatabase = openProfileDatabase): ProfileRepository {
  let opening: Promise<SQLiteDatabase> | null = null;

  const database = () => {
    if (opening) return opening;
    const attempt = (async () => {
      const db = await openDatabase();
      try {
        const version = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
        if (!version || version.user_version < 0 || version.user_version > 1) {
          throw new Error('Unsupported profile database version');
        }
        if (version.user_version === 0) {
          await db.withExclusiveTransactionAsync(async transaction => {
            await transaction.execAsync('CREATE TABLE IF NOT EXISTS child_profile (id INTEGER PRIMARY KEY CHECK (id = 1), profile_json TEXT NOT NULL)');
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
      const row = await db.getFirstAsync<{ profile_json: string }>('SELECT profile_json FROM child_profile WHERE id = 1');
      return row ? decodeProfileJson(row.profile_json) : null;
    },
    async save(profile: ChildProfile) {
      const validated = decodeProfile(profile);
      const db = await database();
      await db.withExclusiveTransactionAsync(async transaction => {
        const current = await transaction.getFirstAsync<{ profile_json: string }>('SELECT profile_json FROM child_profile WHERE id = 1');
        if (current) decodeProfileJson(current.profile_json);
        await transaction.runAsync('INSERT INTO child_profile (id, profile_json) VALUES (1, ?) ON CONFLICT (id) DO UPDATE SET profile_json = excluded.profile_json', JSON.stringify(validated));
      });
    },
  };
}

export const profileRepository = createProfileRepository();
