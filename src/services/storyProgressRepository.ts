import type { SQLiteDatabase } from 'expo-sqlite';

import { bibiBellaStory } from '@/content/stories/bibiBella';
import { decodeStoryProgress } from '@/game/storyEngine';

import { assertStoryCommit, assertStoryRevision, decodeStoryProgressJson, type StoryProgressRepository } from './storyProgressRepository.types';

type OpenDatabase = () => Promise<SQLiteDatabase>;
const openStoryDatabase: OpenDatabase = async () => {
  const { openDatabaseAsync } = await import('expo-sqlite');
  return openDatabaseAsync('moonlit-tales-stories.db');
};

/** Versioned story-only database. Choice identity and checkpoint commit together. */
export function createStoryProgressRepository(openDatabase: OpenDatabase = openStoryDatabase): StoryProgressRepository {
  let opening: Promise<SQLiteDatabase> | null = null;
  const definition = (storyId: string) => { if (storyId !== bibiBellaStory.storyId) throw new Error('Unsupported story'); return bibiBellaStory; };
  const database = () => {
    if (opening) return opening;
    const attempt = (async () => {
      const db = await openDatabase();
      try {
        const version = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
        if (!version || version.user_version < 0 || version.user_version > 1) throw new Error('Unsupported story database version');
        if (version.user_version === 0) await db.withExclusiveTransactionAsync(async transaction => {
          await transaction.execAsync('CREATE TABLE IF NOT EXISTS story_progress (story_id TEXT PRIMARY KEY, progress_json TEXT NOT NULL)');
          await transaction.execAsync('CREATE TABLE IF NOT EXISTS story_choices (run_id TEXT NOT NULL, scene_id TEXT NOT NULL, choice_slot_id TEXT NOT NULL, choice_id TEXT NOT NULL, PRIMARY KEY (run_id, scene_id, choice_slot_id))');
          await transaction.execAsync('PRAGMA user_version = 1');
        });
        return db;
      } catch (error) { await db.closeAsync().catch(() => undefined); throw error; }
    })();
    opening = attempt;
    void attempt.catch(() => { if (opening === attempt) opening = null; });
    return attempt;
  };
  return {
    async load(storyId) {
      const story = definition(storyId);
      const db = await database();
      const row = await db.getFirstAsync<{ progress_json: string }>('SELECT progress_json FROM story_progress WHERE story_id = ?', storyId);
      return row ? decodeStoryProgressJson(row.progress_json, story) : null;
    },
    async save(progress, expected) {
      const story = definition(progress.storyId);
      const validated = decodeStoryProgress(progress, story);
      const db = await database();
      await db.withExclusiveTransactionAsync(async transaction => {
        const row = await transaction.getFirstAsync<{ progress_json: string }>('SELECT progress_json FROM story_progress WHERE story_id = ?', progress.storyId);
        const current = row ? decodeStoryProgressJson(row.progress_json, story) : null;
        assertStoryRevision(current, expected);
        assertStoryCommit(current, validated);
        for (const scene of story.scenes) {
          const choiceId = validated.checkpoint.choices[`${scene.id}:${scene.choiceSlotId}`];
          if (!choiceId) continue;
          const existing = await transaction.getFirstAsync<{ choice_id: string }>('SELECT choice_id FROM story_choices WHERE run_id = ? AND scene_id = ? AND choice_slot_id = ?', validated.checkpoint.runId, scene.id, scene.choiceSlotId);
          if (existing && existing.choice_id !== choiceId) throw new Error('This story choice is already saved');
          if (!existing) await transaction.runAsync('INSERT INTO story_choices (run_id, scene_id, choice_slot_id, choice_id) VALUES (?, ?, ?, ?)', validated.checkpoint.runId, scene.id, scene.choiceSlotId, choiceId);
        }
        await transaction.runAsync('INSERT INTO story_progress (story_id, progress_json) VALUES (?, ?) ON CONFLICT (story_id) DO UPDATE SET progress_json = excluded.progress_json', validated.storyId, JSON.stringify(validated));
      });
    },
  };
}

export const storyProgressRepository = createStoryProgressRepository();
