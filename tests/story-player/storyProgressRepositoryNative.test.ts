/// <reference types="node" />
import { afterEach, expect, jest, test } from '@jest/globals';
import type { SQLiteDatabase } from 'expo-sqlite';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';

import { bibiBellaStory } from '@/content/stories/bibiBella';
import { createStoryProgress, reduceStory } from '@/game/storyEngine';
import { createStoryProgressRepository } from '@/services/storyProgressRepository';

const databases: DatabaseSync[] = [];
afterEach(() => { databases.splice(0).forEach(database => database.close()); });
function sqliteBoundary() {
  const sqlite = new DatabaseSync(':memory:'); databases.push(sqlite);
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
test('native SQL commits one semantic choice and checkpoint atomically', async () => {
  const { sqlite, open } = sqliteBoundary();
  const repository = createStoryProgressRepository(open);
  expect(await repository.load('bibi-bella')).toBeNull();
  const start = createStoryProgress(bibiBellaStory, "run-'quoted");
  await repository.save(start, null);
  const choice = reduceStory(bibiBellaStory, start, { type: 'choose', choiceId: 'wave', expectedRevision: 0 })!;
  await repository.save(choice, { runId: start.checkpoint.runId, revision: 0 });
  expect(await repository.load('bibi-bella')).toEqual(choice);
  expect(sqlite.prepare('SELECT count(*) AS count FROM story_choices').get()?.count).toBe(1);
  await expect(repository.save(choice, { runId: start.checkpoint.runId, revision: 0 })).rejects.toThrow('changed');
});
test('a failing checkpoint write rolls back the semantic choice and allows safe retry', async () => {
  const { sqlite, open } = sqliteBoundary();
  const repository = createStoryProgressRepository(open);
  const start = createStoryProgress(bibiBellaStory, 'run');
  await repository.save(start, null);
  sqlite.exec("CREATE TRIGGER deny_story_update BEFORE UPDATE ON story_progress BEGIN SELECT RAISE(ABORT, 'Disk full'); END;");
  const branch = reduceStory(bibiBellaStory, start, { type: 'choose', choiceId: 'buzz', expectedRevision: 0 })!;
  await expect(repository.save(branch, { runId: 'run', revision: 0 })).rejects.toThrow('Disk full');
  expect(sqlite.prepare('SELECT count(*) AS count FROM story_choices').get()?.count).toBe(0);
  expect(await repository.load('bibi-bella')).toEqual(start);
  sqlite.exec('DROP TRIGGER deny_story_update');
  await repository.save(branch, { runId: 'run', revision: 0 });
  expect(await createStoryProgressRepository(open).load('bibi-bella')).toEqual(branch);
});
test('native future schema and corrupt bookmark are retained without replacing them', async () => {
  const future = sqliteBoundary(); future.sqlite.exec('PRAGMA user_version = 99');
  await expect(createStoryProgressRepository(future.open).load('bibi-bella')).rejects.toThrow('Unsupported');
  expect(future.sqlite.prepare('PRAGMA user_version').get()?.user_version).toBe(99);
  const { sqlite, open } = sqliteBoundary();
  const repository = createStoryProgressRepository(open); await repository.load('bibi-bella');
  sqlite.prepare('INSERT INTO story_progress (story_id, progress_json) VALUES (?, ?)').run('bibi-bella', '{broken');
  await expect(repository.load('bibi-bella')).rejects.toThrow();
  await expect(repository.save(createStoryProgress(bibiBellaStory, 'new-run'), null)).rejects.toThrow();
  expect(sqlite.prepare('SELECT progress_json FROM story_progress').get()?.progress_json).toBe('{broken');
});

test('native old recording timing migrates read-only and the next transaction preserves the saved choice', async () => {
  const { sqlite, open } = sqliteBoundary();
  const repository = createStoryProgressRepository(open);
  await repository.load('bibi-bella');
  const start = createStoryProgress(bibiBellaStory, 'legacy-run');
  const branch = reduceStory(bibiBellaStory, start, { type: 'choose', choiceId: 'buzz', expectedRevision: 0 })!;
  const legacy = { ...branch, checkpoint: { ...branch.checkpoint, contentVersion: 1, paused: true,
    narration: { ...branch.checkpoint.narration, positionMs: 2300 } } };
  const original = JSON.stringify(legacy);
  sqlite.prepare('INSERT INTO story_progress (story_id, progress_json) VALUES (?, ?)').run('bibi-bella', original);
  sqlite.prepare('INSERT INTO story_choices (run_id, scene_id, choice_slot_id, choice_id) VALUES (?, ?, ?, ?)')
    .run('legacy-run', 'daisy-garden', 'hello', 'buzz');

  const migrated = (await repository.load('bibi-bella'))!;
  expect(migrated).toEqual({ ...legacy, checkpoint: { ...legacy.checkpoint, contentVersion: 2,
    narration: { ...legacy.checkpoint.narration, positionMs: 0 } } });
  expect(sqlite.prepare('SELECT progress_json FROM story_progress').get()?.progress_json).toBe(original);

  const resumed = reduceStory(bibiBellaStory, migrated, { type: 'resume' })!;
  await repository.save(resumed, { runId: legacy.checkpoint.runId, revision: legacy.checkpoint.revision });
  expect(sqlite.prepare('SELECT progress_json FROM story_progress').get()?.progress_json).toBe(JSON.stringify(resumed));
  expect(resumed.checkpoint.contentVersion).toBe(2);
  expect(resumed.checkpoint.choices).toEqual({ 'daisy-garden:hello': 'buzz' });
  expect(resumed.checkpoint.flags).toEqual({ greeting: 'buzz' });
  expect(sqlite.prepare('SELECT count(*) AS count FROM story_choices').get()?.count).toBe(1);
  expect(sqlite.prepare('SELECT choice_id FROM story_choices').get()?.choice_id).toBe('buzz');
  expect(await createStoryProgressRepository(open).load('bibi-bella')).toEqual(resumed);

  const alternate = reduceStory(bibiBellaStory, start, { type: 'choose', choiceId: 'wave', expectedRevision: 0 })!;
  await expect(repository.save({ ...alternate, checkpoint: { ...alternate.checkpoint,
    revision: resumed.checkpoint.revision + 1 } },
  { runId: resumed.checkpoint.runId, revision: resumed.checkpoint.revision })).rejects.toThrow('cannot be replaced');
  expect(sqlite.prepare('SELECT choice_id FROM story_choices').get()?.choice_id).toBe('buzz');
  expect(sqlite.prepare('SELECT progress_json FROM story_progress').get()?.progress_json).toBe(JSON.stringify(resumed));
});

test('native damaged legacy audio timing remains rejected without overwriting the prior checkpoint', async () => {
  const { sqlite, open } = sqliteBoundary();
  const repository = createStoryProgressRepository(open);
  await repository.load('bibi-bella');
  const start = createStoryProgress(bibiBellaStory, 'legacy-run');
  const damaged = { ...start, checkpoint: { ...start.checkpoint, contentVersion: 1,
    narration: { ...start.checkpoint.narration, positionMs: -20 } } };
  const original = JSON.stringify(damaged);
  sqlite.prepare('INSERT INTO story_progress (story_id, progress_json) VALUES (?, ?)').run('bibi-bella', original);
  await expect(repository.load('bibi-bella')).rejects.toThrow('damaged');
  expect(sqlite.prepare('SELECT progress_json FROM story_progress').get()?.progress_json).toBe(original);
});
