import { describe, expect, it } from '@jest/globals';

import { bibiBellaCopy } from '@/content/locales/en/bibiBella';
import { bibiBellaStory } from '@/content/stories/bibiBella';
import { createStoryProgress, decodeStoryProgress, reduceStory, validateStory } from '@/game/storyEngine';
import type { StoryDefinition, StoryProgress } from '@/game/storyTypes';

const compositions = ['bibi-bella.daisy-garden', 'bibi-bella.dewdrop', 'bibi-bella.evening-path', 'bibi-bella.goodnight-promise'];
const reactions = ['bibi-bella.wave', 'bibi-bella.buzz', 'bibi-bella.share', 'bibi-bella.leaf-cup',
  'bibi-bella.walk', 'bibi-bella.flutter', 'bibi-bella.goodnight-wave', 'bibi-bella.kiss'];

describe('Bibi and Bella authored story and pure engine', () => {
  it('validates real English keys, four compositions, and supported reactions', () => {
    expect(validateStory(bibiBellaStory, bibiBellaCopy, compositions, reactions)).toEqual([]);
    expect(bibiBellaStory.scenes).toHaveLength(4);
  });
  it.each(Array.from({ length: 16 }, (_, index) => index))('all branches reach the peaceful ending, combination %i', combination => {
    let progress = createStoryProgress(bibiBellaStory, `run-${combination}`);
    bibiBellaStory.scenes.forEach((scene, index) => {
      expect(progress.checkpoint.sceneId).toBe(scene.id);
      // Completion is historical on final entry, without skipping its interaction.
      expect(progress.historicalCompleted).toBe(index === 3);
      expect(progress.checkpoint.phase).toBe('awaiting_input');
      expect(decodeStoryProgress(progress, bibiBellaStory)).toEqual(progress);
      const choice = scene.choices[(combination >> index) & 1]!;
      const previousRevision = progress.checkpoint.revision;
      progress = reduceStory(bibiBellaStory, progress, { type: 'choose', choiceId: choice.id, expectedRevision: previousRevision })!;
      expect(progress.checkpoint.phase).toBe('feedback');
      expect(progress.checkpoint.responseTextKey).toBe(choice.responseTextKey);
      expect(reduceStory(bibiBellaStory, progress, { type: 'choose', choiceId: scene.choices[0]!.id, expectedRevision: progress.checkpoint.revision })).toBeNull();
      expect(decodeStoryProgress(progress, bibiBellaStory)).toEqual(progress);
      progress = reduceStory(bibiBellaStory, progress, { type: 'next', expectedRevision: progress.checkpoint.revision })!;
    });
    expect(progress.checkpoint.phase).toBe('complete');
    expect(progress.checkpoint.completedCoreSceneIds).toEqual(bibiBellaStory.scenes.map(scene => scene.id));
    expect(Object.keys(progress.checkpoint.choices)).toHaveLength(4);
    expect(decodeStoryProgress(progress, bibiBellaStory)).toEqual(progress);
  });
  it('rejects stale revisions, unknown choices, pause selections, and early Next', () => {
    const progress = createStoryProgress(bibiBellaStory, 'run');
    expect(reduceStory(bibiBellaStory, progress, { type: 'choose', choiceId: 'wave', expectedRevision: 3 })).toBeNull();
    expect(reduceStory(bibiBellaStory, progress, { type: 'choose', choiceId: 'missing', expectedRevision: 0 })).toBeNull();
    expect(reduceStory(bibiBellaStory, progress, { type: 'next', expectedRevision: 0 })).toBeNull();
    const paused = reduceStory(bibiBellaStory, progress, { type: 'pause' })!;
    expect(reduceStory(bibiBellaStory, paused, { type: 'choose', choiceId: 'wave', expectedRevision: 1 })).toBeNull();
    const resumed = reduceStory(bibiBellaStory, paused, { type: 'resume' })!;
    expect(resumed.checkpoint.sceneId).toBe(progress.checkpoint.sceneId);
    expect(resumed.checkpoint.choices).toEqual({});
  });
  it('rejects missing references, duplicate IDs, broken destinations, cycles, and unreachable scenes', () => {
    const broken: StoryDefinition = { ...bibiBellaStory, scenes: [
      { ...bibiBellaStory.scenes[0]!, textKey: 'missing', choices: [
        { ...bibiBellaStory.scenes[0]!.choices[0]!, nextSceneId: 'missing' },
        { ...bibiBellaStory.scenes[0]!.choices[0]!, nextSceneId: 'daisy-garden' },
      ] }, ...bibiBellaStory.scenes.slice(1),
    ] };
    const errors = validateStory(broken, bibiBellaCopy, [], []);
    expect(errors).toEqual(expect.arrayContaining(['Missing text: missing', 'Broken scene link: missing',
      'Duplicate or blank choice: daisy-garden/wave', 'Branch cannot finish: daisy-garden', 'Unreachable scene: dewdrop']));
  });
  it('retains completion history on a fresh replay and rejects corrupt or future checkpoints', () => {
    const replay = createStoryProgress(bibiBellaStory, 'fresh-run', true);
    expect(replay.historicalCompleted).toBe(true);
    expect(replay.checkpoint.completedCoreSceneIds).toEqual([]);
    expect(() => decodeStoryProgress({ ...replay, checkpoint: { ...replay.checkpoint,
      contentVersion: bibiBellaStory.contentVersion + 1 } }, bibiBellaStory)).toThrow();
    expect(() => decodeStoryProgress({ ...replay, checkpoint: { ...replay.checkpoint, flags: { guide: 'ghost' } } }, bibiBellaStory)).toThrow();
    expect(() => decodeStoryProgress({ ...replay, checkpoint: { ...replay.checkpoint,
      choices: { 'evening-path:guide': 'walk' } } }, bibiBellaStory)).toThrow();
    expect(() => decodeStoryProgress({ ...replay, checkpoint: { ...replay.checkpoint, completedCoreSceneIds: ['goodnight-promise'] } }, bibiBellaStory)).toThrow();
  });
});

function bookmarkAt(part: 'intro' | 'feedback' | 'ending'): StoryProgress {
  let progress = createStoryProgress(bibiBellaStory, `recording-upgrade-${part}`);
  if (part === 'feedback') return reduceStory(bibiBellaStory, progress,
    { type: 'choose', choiceId: 'wave', expectedRevision: progress.checkpoint.revision })!;
  if (part === 'ending') {
    for (const scene of bibiBellaStory.scenes) {
      progress = reduceStory(bibiBellaStory, progress,
        { type: 'choose', choiceId: scene.choices[0]!.id, expectedRevision: progress.checkpoint.revision })!;
      progress = reduceStory(bibiBellaStory, progress,
        { type: 'next', expectedRevision: progress.checkpoint.revision })!;
    }
  }
  return progress;
}

describe('compatible replacement narration recordings', () => {
  it.each(['intro', 'feedback', 'ending'] as const)(
    'replays unfinished legacy %s from zero without changing its saved branch or progress', part => {
      const current = bookmarkAt(part);
      const legacy = { ...current, checkpoint: { ...current.checkpoint, contentVersion: 1, paused: true,
        narration: { ...current.checkpoint.narration, positionMs: 3456 } } };
      Object.freeze(legacy.checkpoint.narration); Object.freeze(legacy.checkpoint); Object.freeze(legacy);
      const migrated = decodeStoryProgress(legacy, bibiBellaStory);
      expect(migrated).toEqual({ ...legacy, checkpoint: { ...legacy.checkpoint,
        contentVersion: bibiBellaStory.contentVersion,
        narration: { ...legacy.checkpoint.narration, positionMs: 0 } } });
      expect(migrated).not.toBe(legacy);
      expect(migrated.checkpoint).not.toBe(legacy.checkpoint);
      expect(legacy.checkpoint.contentVersion).toBe(1);
      expect(legacy.checkpoint.narration.positionMs).toBe(3456);
    });

  it.each(['intro', 'feedback', 'ending'] as const)(
    'retains finished legacy %s speech rather than delivering it again', part => {
      const current = bookmarkAt(part);
      const legacy = { ...current, checkpoint: { ...current.checkpoint, contentVersion: 1,
        narration: { ...current.checkpoint.narration, positionMs: 1200, finished: true } } };
      expect(decodeStoryProgress(legacy, bibiBellaStory)).toEqual({ ...legacy,
        checkpoint: { ...legacy.checkpoint, contentVersion: bibiBellaStory.contentVersion } });
    });

  it('retains an in-progress position when its recordings are already current', () => {
    const current = bookmarkAt('feedback');
    const paused = { ...current, checkpoint: { ...current.checkpoint, paused: true,
      narration: { ...current.checkpoint.narration, positionMs: 2345 } } };
    expect(decodeStoryProgress(paused, bibiBellaStory)).toBe(paused);
  });

  it('validates damaged legacy narration and semantic state before attempting an upgrade', () => {
    const current = bookmarkAt('feedback');
    const legacy = { ...current, checkpoint: { ...current.checkpoint, contentVersion: 1 } };
    for (const invalidPosition of [-1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => decodeStoryProgress({ ...legacy, checkpoint: { ...legacy.checkpoint,
        narration: { ...legacy.checkpoint.narration, positionMs: invalidPosition } } }, bibiBellaStory)).toThrow();
    }
    expect(() => decodeStoryProgress({ ...legacy, checkpoint: { ...legacy.checkpoint,
      narration: { ...legacy.checkpoint.narration, clipId: 'ending' } } }, bibiBellaStory)).toThrow();
    expect(() => decodeStoryProgress({ ...legacy, checkpoint: { ...legacy.checkpoint,
      flags: { greeting: 'buzz' } } }, bibiBellaStory)).toThrow();
    expect(() => decodeStoryProgress({ ...legacy, checkpoint: { ...legacy.checkpoint,
      completedCoreSceneIds: ['goodnight-promise'] } }, bibiBellaStory)).toThrow();
  });

  it('accepts only the explicitly declared recording version and rejects unsupported past or future versions', () => {
    const current = bookmarkAt('intro');
    for (const version of [0, bibiBellaStory.contentVersion + 1, 99]) {
      expect(() => decodeStoryProgress({ ...current, checkpoint: { ...current.checkpoint,
        contentVersion: version } }, bibiBellaStory)).toThrow();
    }
    const laterStory = { ...bibiBellaStory, contentVersion: 3, narrationUpgradeFromVersion: 2 };
    expect(() => decodeStoryProgress({ ...current, checkpoint: { ...current.checkpoint,
      contentVersion: 1 } }, laterStory)).toThrow();
  });

  it.each([0, -1, 1.5, 2, 3, Number.NaN])('rejects invalid recording-upgrade metadata %s', previous => {
    const invalidStory = { ...bibiBellaStory, narrationUpgradeFromVersion: previous };
    expect(validateStory(invalidStory, bibiBellaCopy, compositions, reactions))
      .toContain('Invalid narration recording upgrade');
    expect(() => decodeStoryProgress(bookmarkAt('intro'), invalidStory)).toThrow();
  });
});

