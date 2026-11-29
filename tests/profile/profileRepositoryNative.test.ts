/// <reference types="node" />

import { afterEach, expect, jest, test } from '@jest/globals';
import type { SQLiteDatabase } from 'expo-sqlite';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';

import { createProfileRepository } from '@/services/profileRepository';

const databases: DatabaseSync[] = [];
afterEach(() => { for (const db of databases.splice(0)) db.close(); });

/** Run actual SQL with a small async API boundary; this does not load native Expo. */
function sqliteBoundary() {
  const sqlite = new DatabaseSync(':memory:');
  databases.push(sqlite);
  const boundary = {
    getFirstAsync: async (sql: string, ...params: SQLInputValue[]) => sqlite.prepare(sql).get(...params) ?? null,
    execAsync: async (sql: string) => { sqlite.exec(sql); },
    runAsync: async (sql: string, ...params: SQLInputValue[]) => sqlite.prepare(sql).run(...params),
    closeAsync: jest.fn(async () => undefined),
    withExclusiveTransactionAsync: async (operation: (transaction: unknown) => Promise<void>) => {
      sqlite.exec('BEGIN');
      try {
        await operation(boundary);
        sqlite.exec('COMMIT');
      } catch (error) {
        sqlite.exec('ROLLBACK');
        throw error;
      }
    },
  };
  return { sqlite, boundary, open: async () => boundary as unknown as SQLiteDatabase };
}

test('new native repository migrates schema and stores quoted Unicode names with bound SQL', async () => {
  const { sqlite, open } = sqliteBoundary();
  const repository = createProfileRepository(open);
  expect(await repository.load()).toBeNull();
  expect(sqlite.prepare('PRAGMA user_version').get()?.user_version).toBe(1);
  await repository.save({ schemaVersion: 1, nickname: "Mía O'Neil" });
  expect(await createProfileRepository(open).load()).toEqual({ schemaVersion: 1, nickname: "Mía O'Neil" });
  expect(sqlite.prepare('SELECT count(*) AS count FROM child_profile').get()?.count).toBe(1);
});

test('a failed native write rolls back, keeps the prior profile, and allows retry', async () => {
  const { sqlite, open } = sqliteBoundary();
  const repository = createProfileRepository(open);
  await repository.save({ schemaVersion: 1, nickname: 'Mia' });
  sqlite.exec("CREATE TRIGGER deny_update BEFORE UPDATE ON child_profile BEGIN SELECT RAISE(ABORT, 'Write unavailable'); END;");
  await expect(repository.save({ schemaVersion: 1, nickname: 'María' })).rejects.toThrow('Write unavailable');
  expect(await repository.load()).toEqual({ schemaVersion: 1, nickname: 'Mia' });
  sqlite.exec('DROP TRIGGER deny_update');
  await repository.save({ schemaVersion: 1, nickname: 'María' });
  expect(await repository.load()).toEqual({ schemaVersion: 1, nickname: 'María' });
});

test('future native schema is rejected before creating tables or changing the version', async () => {
  const { sqlite, open, boundary } = sqliteBoundary();
  sqlite.exec('PRAGMA user_version = 2');
  const repository = createProfileRepository(open);
  await expect(repository.load()).rejects.toThrow('Unsupported');
  expect(sqlite.prepare('PRAGMA user_version').get()?.user_version).toBe(2);
  expect(sqlite.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all()).toEqual([]);
  expect(boundary.closeAsync).toHaveBeenCalledTimes(1);
});

test('corrupt native profile bytes are retained through rejected restore and save', async () => {
  const { sqlite, open } = sqliteBoundary();
  const repository = createProfileRepository(open);
  await repository.load();
  sqlite.prepare('INSERT INTO child_profile (id, profile_json) VALUES (1, ?)').run('{broken');
  await expect(repository.load()).rejects.toThrow();
  await expect(repository.save({ schemaVersion: 1, nickname: 'Mia' })).rejects.toThrow();
  expect(sqlite.prepare('SELECT profile_json FROM child_profile WHERE id = 1').get()?.profile_json).toBe('{broken');
});
