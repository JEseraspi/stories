import { describe, expect, it, jest } from '@jest/globals';

import { bibiBellaStory } from '@/content/stories/bibiBella';
import { createStoryProgress, reduceStory } from '@/game/storyEngine';
import { createStoryProgressRepository, STORY_PROGRESS_STORAGE_PREFIX } from '@/services/storyProgressRepository.web';

function storageFixture() {
  const data = new Map<string, string>();
  const storage = { getItem: jest.fn((key: string) => data.get(key) ?? null),
    setItem: jest.fn((key: string, value: string) => { data.set(key, value); }) };
  return { data, storage, repository: createStoryProgressRepository(() => storage) };
}
describe('web story bookmarks', () => {
  it('commits branch, flags and checkpoint together and restores the same feedback', async () => {
    const { repository, data } = storageFixture();
    const start = createStoryProgress(bibiBellaStory, 'run');
    await repository.save(start, null);
    const branch = reduceStory(bibiBellaStory, start, { type: 'choose', choiceId: 'buzz', expectedRevision: 0 })!;
    await repository.save(branch, { runId: 'run', revision: 0 });
    expect(await repository.load('bibi-bella')).toEqual(branch);
    expect(JSON.parse(data.get(STORY_PROGRESS_STORAGE_PREFIX + 'bibi-bella')!).checkpoint.flags).toEqual({ greeting: 'buzz' });
  });
  it('rejects an alternate choice from a stale revision without touching storage', async () => {
    const { repository, storage } = storageFixture();
    const start = createStoryProgress(bibiBellaStory, 'run');
    await repository.save(start, null);
    const wave = reduceStory(bibiBellaStory, start, { type: 'choose', choiceId: 'wave', expectedRevision: 0 })!;
    const buzz = reduceStory(bibiBellaStory, start, { type: 'choose', choiceId: 'buzz', expectedRevision: 0 })!;
    await repository.save(wave, { runId: 'run', revision: 0 });
    await expect(repository.save(buzz, { runId: 'run', revision: 0 })).rejects.toThrow('changed');
    expect(storage.setItem).toHaveBeenCalledTimes(2);
    expect(await repository.load('bibi-bella')).toEqual(wave);
  });
  it('preserves corrupt/future data and other story records', async () => {
    const { repository, data, storage } = storageFixture();
    const key = STORY_PROGRESS_STORAGE_PREFIX + 'bibi-bella';
    data.set(key, '{"schemaVersion":99}');
    data.set(STORY_PROGRESS_STORAGE_PREFIX + 'other-story', 'untouched');
    await expect(repository.load('bibi-bella')).rejects.toThrow();
    await expect(repository.save(createStoryProgress(bibiBellaStory, 'run'), null)).rejects.toThrow();
    expect(storage.setItem).not.toHaveBeenCalled();
    expect(data.get(STORY_PROGRESS_STORAGE_PREFIX + 'other-story')).toBe('untouched');
  });
  it('keeps the prior checkpoint when quota/save fails', async () => {
    const { repository, storage } = storageFixture();
    const start = createStoryProgress(bibiBellaStory, 'run');
    await repository.save(start, null);
    storage.setItem.mockImplementationOnce(() => { throw new Error('quota'); });
    const branch = reduceStory(bibiBellaStory, start, { type: 'choose', choiceId: 'wave', expectedRevision: 0 })!;
    await expect(repository.save(branch, { runId: 'run', revision: 0 })).rejects.toThrow('quota');
    expect(await repository.load('bibi-bella')).toEqual(start);
  });
  it('migrates old recording timing without writing on load and persists the upgrade on the next valid commit', async () => {
    const { repository, data, storage } = storageFixture();
    const start = createStoryProgress(bibiBellaStory, 'legacy-run');
    const branch = reduceStory(bibiBellaStory, start, { type: 'choose', choiceId: 'buzz', expectedRevision: 0 })!;
    const legacy = { ...branch, checkpoint: { ...branch.checkpoint, contentVersion: 1, paused: true,
      narration: { ...branch.checkpoint.narration, positionMs: 2300 } } };
    const key = STORY_PROGRESS_STORAGE_PREFIX + 'bibi-bella';
    const original = JSON.stringify(legacy);
    data.set(key, original);

    const migrated = (await repository.load('bibi-bella'))!;
    expect(migrated).toEqual({ ...legacy, checkpoint: { ...legacy.checkpoint, contentVersion: 2,
      narration: { ...legacy.checkpoint.narration, positionMs: 0 } } });
    expect(storage.setItem).not.toHaveBeenCalled();
    expect(data.get(key)).toBe(original);

    const resumed = reduceStory(bibiBellaStory, migrated, { type: 'resume' })!;
    await repository.save(resumed, { runId: legacy.checkpoint.runId, revision: legacy.checkpoint.revision });
    expect(JSON.parse(data.get(key)!)).toEqual(resumed);
    expect(resumed.checkpoint.contentVersion).toBe(2);
    expect(resumed.checkpoint.choices).toEqual({ 'daisy-garden:hello': 'buzz' });
    expect(resumed.checkpoint.flags).toEqual({ greeting: 'buzz' });
    expect(await repository.load('bibi-bella')).toEqual(resumed);

    const alternate = reduceStory(bibiBellaStory, start, { type: 'choose', choiceId: 'wave', expectedRevision: 0 })!;
    await expect(repository.save({ ...alternate, checkpoint: { ...alternate.checkpoint,
      revision: resumed.checkpoint.revision + 1 } },
    { runId: resumed.checkpoint.runId, revision: resumed.checkpoint.revision })).rejects.toThrow('cannot be replaced');
    expect(data.get(key)).toBe(JSON.stringify(resumed));
  });
  it('does not repair a damaged legacy recording bookmark or overwrite its original JSON', async () => {
    const { repository, data, storage } = storageFixture();
    const start = createStoryProgress(bibiBellaStory, 'legacy-run');
    const damaged = { ...start, checkpoint: { ...start.checkpoint, contentVersion: 1,
      narration: { ...start.checkpoint.narration, positionMs: -20 } } };
    const key = STORY_PROGRESS_STORAGE_PREFIX + 'bibi-bella';
    const original = JSON.stringify(damaged);
    data.set(key, original);
    await expect(repository.load('bibi-bella')).rejects.toThrow('damaged');
    expect(storage.setItem).not.toHaveBeenCalled();
    expect(data.get(key)).toBe(original);
  });
});

