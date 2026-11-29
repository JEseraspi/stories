import { decodeStoryProgress } from '@/game/storyEngine';
import type { StoryDefinition, StoryProgress } from '@/game/storyTypes';

export type StoryRevision = Readonly<{ runId: string; revision: number }>;
export type StoryProgressRepository = {
  load(storyId: string): Promise<StoryProgress | null>;
  save(progress: StoryProgress, expected: StoryRevision | null): Promise<void>;
};

export function assertStoryRevision(current: StoryProgress | null, expected: StoryRevision | null) {
  if (expected === null ? current !== null : current?.checkpoint.runId !== expected.runId || current.checkpoint.revision !== expected.revision) {
    throw new Error('Story bookmark changed; restore it before continuing');
  }
}

export function assertStoryCommit(current: StoryProgress | null, proposed: StoryProgress) {
  if (!current) {
    if (proposed.checkpoint.revision !== 0) throw new Error('A new story must start at its first checkpoint');
    return;
  }
  if (current.historicalCompleted && !proposed.historicalCompleted) throw new Error('Completion history must be retained');
  if (current.checkpoint.runId !== proposed.checkpoint.runId) {
    if (proposed.checkpoint.revision !== 0) throw new Error('A replay must start at its first checkpoint');
    return;
  }
  if (proposed.checkpoint.revision !== current.checkpoint.revision + 1) throw new Error('Invalid story revision');
  for (const [key, choice] of Object.entries(current.checkpoint.choices)) {
    if (proposed.checkpoint.choices[key] !== choice) throw new Error('A saved choice cannot be replaced');
  }
}

export function decodeStoryProgressJson(value: string, story: StoryDefinition): StoryProgress {
  return decodeStoryProgress(JSON.parse(value) as unknown, story);
}
