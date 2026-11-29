/// <reference types="node" />

import { afterEach, expect, jest, test } from '@jest/globals';
import type { SQLiteDatabase } from 'expo-sqlite';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';

import { DEFAULT_SETTINGS } from '@/game/settings';
import { createSettingsRepository } from '@/services/settingsRepository';

const databases: DatabaseSync[] = [];
afterEach(() => { for (const db of databases.splice(0)) db.close(); });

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
      try { await operation(boundary); sqlite.exec('COMMIT'); }
      catch (error) { sqlite.exec('ROLLBACK'); throw error; }
    },
  };
  return { sqlite, boundary, open: async () => boundary as unknown as SQLiteDatabase };
}

test('native settings migrate and persist separate from profile records', async () => {
  const { sqlite, open } = sqliteBoundary();
  const repository = createSettingsRepository(open);
  expect(await repository.load()).toBeNull();
  expect(sqlite.prepare('PRAGMA user_version').get()?.user_version).toBe(1);
  await repository.save({ ...DEFAULT_SETTINGS, readingMode: 'read-together', muted: true });
  expect(await createSettingsRepository(open).load()).toEqual({ ...DEFAULT_SETTINGS, readingMode: 'read-together', muted: true });
  expect(sqlite.prepare('SELECT count(*) AS count FROM app_settings').get()?.count).toBe(1);
});

test('failed native writes roll back and retry preserves the previous preferences', async () => {
  const { sqlite, open } = sqliteBoundary();
  const repository = createSettingsRepository(open);
  await repository.save({ ...DEFAULT_SETTINGS });
  sqlite.exec("CREATE TRIGGER deny_update BEFORE UPDATE ON app_settings BEGIN SELECT RAISE(ABORT, 'Write unavailable'); END;");
  await expect(repository.save({ ...DEFAULT_SETTINGS, muted: true })).rejects.toThrow('Write unavailable');
  expect(await repository.load()).toEqual(DEFAULT_SETTINGS);
  sqlite.exec('DROP TRIGGER deny_update');
  await repository.save({ ...DEFAULT_SETTINGS, muted: true });
  expect(await repository.load()).toEqual({ ...DEFAULT_SETTINGS, muted: true });
});

test('future database versions are rejected before any mutation', async () => {
  const { sqlite, open, boundary } = sqliteBoundary();
  sqlite.exec('PRAGMA user_version = 2');
  await expect(createSettingsRepository(open).load()).rejects.toThrow('Unsupported');
  expect(sqlite.prepare('PRAGMA user_version').get()?.user_version).toBe(2);
  expect(sqlite.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all()).toEqual([]);
  expect(boundary.closeAsync).toHaveBeenCalledTimes(1);
});

test('corrupt stored settings are preserved when restoring or saving fails', async () => {
  const { sqlite, open } = sqliteBoundary();
  const repository = createSettingsRepository(open);
  await repository.load();
  sqlite.prepare('INSERT INTO app_settings (id, settings_json) VALUES (1, ?)').run('{broken');
  await expect(repository.load()).rejects.toThrow();
  await expect(repository.save({ ...DEFAULT_SETTINGS })).rejects.toThrow();
  expect(sqlite.prepare('SELECT settings_json FROM app_settings WHERE id = 1').get()?.settings_json).toBe('{broken');
});
