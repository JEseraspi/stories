import { bibiBellaStory } from '@/content/stories/bibiBella';
import { decodeStoryProgress } from '@/game/storyEngine';

import { assertStoryCommit, assertStoryRevision, decodeStoryProgressJson, type StoryProgressRepository } from './storyProgressRepository.types';

export const STORY_PROGRESS_STORAGE_PREFIX = 'moonlit-tales.story-progress.';
type StoryStorage = Pick<Storage, 'getItem' | 'setItem'>;

/** Per-story records: updating one bookmark never replaces another story. */
export function createStoryProgressRepository(getStorage: () => StoryStorage = () => globalThis.localStorage): StoryProgressRepository {
  const definition = (storyId: string) => { if (storyId !== bibiBellaStory.storyId) throw new Error('Unsupported story'); return bibiBellaStory; };
  return {
    async load(storyId) {
      const value = getStorage().getItem(STORY_PROGRESS_STORAGE_PREFIX + storyId);
      return value === null ? null : decodeStoryProgressJson(value, definition(storyId));
    },
    async save(progress, expected) {
      const story = definition(progress.storyId);
      const validated = decodeStoryProgress(progress, story);
      const storage = getStorage();
      const key = STORY_PROGRESS_STORAGE_PREFIX + progress.storyId;
      const current = storage.getItem(key);
      const decoded = current === null ? null : decodeStoryProgressJson(current, story);
      assertStoryRevision(decoded, expected); assertStoryCommit(decoded, validated);
      // One synchronous localStorage replacement is atomic for this document.
      storage.setItem(key, JSON.stringify(validated));
    },
  };
}

export const storyProgressRepository = createStoryProgressRepository();
