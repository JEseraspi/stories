import { afterEach, describe, expect, it, jest } from '@jest/globals';

import { bibiBellaStory } from '@/content/stories/bibiBella';
import { createStoryProgress, reduceStory } from '@/game/storyEngine';
import type { StoryProgress } from '@/game/storyTypes';
import type { StoryNarrationAdapter, StoryNarrationEvent } from '@/services/storyNarration.types';
import { createStoryProgressRepository, STORY_PROGRESS_STORAGE_PREFIX } from '@/services/storyProgressRepository.web';
import type { StoryProgressRepository } from '@/services/storyProgressRepository.types';
import { createStorySessionCoordinator, type StorySessionCoordinator } from '@/services/storySessionCoordinator';

const owners: StorySessionCoordinator[] = [];
afterEach(() => { owners.splice(0).forEach(owner => owner.dispose()); jest.useRealTimers(); });
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(finish => { resolve = finish; });
  return { promise, resolve };
}
function fixture(initial: StoryProgress | null = null) {
  const data = new Map<string, string>();
  const real = createStoryProgressRepository(() => ({ getItem: key => data.get(key) ?? null,
    setItem: (key, value) => { data.set(key, value); } }));
  const repository = { load: jest.fn<StoryProgressRepository['load']>(async id => initial ?? real.load(id)),
    save: jest.fn<StoryProgressRepository['save']>(async (progress, expected) => { initial = null; await real.save(progress, expected); }) };
  const listeners = new Set<(event: StoryNarrationEvent) => void>();
  let positionMs = 0;
  const audio: StoryNarrationAdapter = { play: jest.fn(async () => undefined), getPosition: () => positionMs,
    pause: jest.fn(() => positionMs), stop: jest.fn(), setVolume: jest.fn(),
    subscribe: listener => { listeners.add(listener); return () => { listeners.delete(listener); }; }, dispose: jest.fn() };
  let run = 0;
  const owner = createStorySessionCoordinator(repository, audio, () => `run-${++run}`);
  owners.push(owner);
  return { owner, repository, audio, setPosition: (next: number) => { positionMs = next; },
    emit: (event: StoryNarrationEvent) => listeners.forEach(listener => listener(event)), real, data };
}
const flush = async () => { for (let i = 0; i < 12; i += 1) await Promise.resolve(); };

describe('serialized story sessions', () => {
  it('does not publish feedback or accept different repeated taps before the one atomic save', async () => {
    const { owner, repository } = fixture();
    await owner.load(); await owner.start();
    const saving = deferred<void>();
    repository.save.mockImplementationOnce(() => saving.promise);
    const first = owner.choose('wave', 0);
    expect(owner.getState().busy).toBe(true);
    expect(owner.getState().checkpoint?.phase).toBe('awaiting_input');
    expect(await owner.choose('buzz', 0)).toBe(false);
    saving.resolve();
    expect(await first).toBe(true);
    expect(owner.getState().checkpoint?.phase).toBe('feedback');
    expect(owner.getState().checkpoint?.flags).toEqual({ greeting: 'wave' });
    expect(repository.save).toHaveBeenCalledTimes(2);
  });
  it('retry reconciles an ambiguous successful write instead of selecting or saving twice', async () => {
    const { owner, repository, real } = fixture();
    await owner.load(); await owner.start();
    repository.save.mockImplementationOnce(async (value, expected) => {
      await real.save(value, expected); throw new Error('Connection lost after commit');
    });
    expect(await owner.choose('buzz', 0)).toBe(false);
    expect(owner.getState().status).toBe('error');
    expect(owner.getState().checkpoint?.phase).toBe('awaiting_input');
    expect(await owner.retry()).toBe(true);
    expect(owner.getState().checkpoint?.choices).toEqual({ 'daisy-garden:hello': 'buzz' });
    expect(repository.save).toHaveBeenCalledTimes(2);
  });
  it('failed write retry retains the originally chosen branch', async () => {
    const { owner, repository } = fixture();
    await owner.load(); await owner.start();
    repository.save.mockRejectedValueOnce(new Error('Disk full'));
    expect(await owner.choose('wave', 0)).toBe(false);
    expect(await owner.choose('buzz', 0)).toBe(false);
    expect(await owner.retry()).toBe(true);
    expect(owner.getState().checkpoint?.flags).toEqual({ greeting: 'wave' });
  });
  it('restore is silent and explicitly paused, preserving branch and response', async () => {
    const first = fixture();
    await first.owner.load(); await first.owner.start(); await first.owner.choose('wave', 0);
    const saved = await first.real.load('bibi-bella');
    const restored = fixture(saved);
    await restored.owner.load();
    expect(restored.owner.getState().checkpoint).toEqual({ ...saved!.checkpoint, paused: true });
    expect(restored.audio.play).not.toHaveBeenCalled();
    await restored.owner.start();
    expect(restored.owner.getState().checkpoint?.phase).toBe('feedback');
    expect(restored.audio.play).toHaveBeenLastCalledWith('wave.response', expect.any(String), 0);
  });
  it.each([{ version: 1, expectedPosition: 0 }, { version: bibiBellaStory.contentVersion, expectedPosition: 2345 }])(
    'silently loads recording version $version and resumes its response at $expectedPosition only after Continue', async ({ version, expectedPosition }) => {
      const { owner, repository, audio, data, real } = fixture();
      const start = createStoryProgress(bibiBellaStory, 'saved-narrator-run');
      const branch = reduceStory(bibiBellaStory, start, { type: 'choose', choiceId: 'wave', expectedRevision: 0 })!;
      const saved = { ...branch, checkpoint: { ...branch.checkpoint, contentVersion: version, paused: true,
        narration: { ...branch.checkpoint.narration, positionMs: 2345 } } };
      const key = STORY_PROGRESS_STORAGE_PREFIX + 'bibi-bella';
      const original = JSON.stringify(saved); data.set(key, original);
      await owner.load();
      expect(owner.getState().checkpoint?.contentVersion).toBe(bibiBellaStory.contentVersion);
      expect(owner.getState().checkpoint?.narration.positionMs).toBe(expectedPosition);
      expect(owner.getState().checkpoint?.paused).toBe(true);
      expect(audio.play).not.toHaveBeenCalled();
      expect(repository.save).not.toHaveBeenCalled();
      expect(data.get(key)).toBe(original);
      expect(await owner.start()).toBe(true);
      expect(audio.play).toHaveBeenCalledTimes(1);
      expect(audio.play).toHaveBeenLastCalledWith('wave.response', expect.any(String), expectedPosition);
      const persisted = (await real.load('bibi-bella'))!;
      expect(persisted.checkpoint).toEqual({ ...saved.checkpoint,
        contentVersion: bibiBellaStory.contentVersion, revision: saved.checkpoint.revision + 1, paused: false,
        narration: { ...saved.checkpoint.narration, positionMs: expectedPosition } });
      expect(persisted.historicalCompleted).toBe(saved.historicalCompleted);
    });
  it('pause during an in-flight choice saves the committed branch and prevents response autoplay', async () => {
    const { owner, repository, audio, real } = fixture();
    await owner.load(); await owner.start();
    const gate = deferred<void>();
    repository.save.mockImplementationOnce(async (value, expected) => { await gate.promise; await real.save(value, expected); });
    const choosing = owner.choose('wave', 0);
    const pausing = owner.pause();
    expect(owner.pause()).toBe(pausing);
    gate.resolve();
    expect(await choosing).toBe(true);
    expect(await pausing).toBe(true);
    expect(owner.getState().checkpoint?.paused).toBe(true);
    expect(owner.getState().checkpoint?.choices).toEqual({ 'daisy-garden:hello': 'wave' });
    expect(audio.play).toHaveBeenCalledTimes(1);
  });
  it('ignores stale speech completion and replay cannot change branch or scene progress', async () => {
    const { owner, audio, emit } = fixture();
    await owner.load(); await owner.start();
    const introToken = (audio.play as jest.Mock).mock.calls[0]![1] as string;
    await owner.choose('wave', 0);
    const chosen = owner.getState().checkpoint;
    emit({ type: 'ended', clipId: 'daisy-garden.intro', token: introToken });
    await flush();
    expect(owner.getState().checkpoint).toEqual(chosen);
    owner.replayNarration();
    const replayToken = (audio.play as jest.Mock).mock.calls.at(-1)![1] as string;
    emit({ type: 'ended', clipId: 'wave.response', token: replayToken });
    await flush();
    expect(owner.getState().checkpoint).toEqual({ ...chosen, revision: chosen!.revision + 1,
      narration: { clipId: 'wave.response', positionMs: 0, finished: true } });
  });
  it('checkpoints spoken position periodically and resumes only after explicit input', async () => {
    jest.useFakeTimers();
    const { owner, audio, setPosition } = fixture();
    await owner.load(); await owner.start();
    setPosition(2100); jest.advanceTimersByTime(2000); await flush();
    expect(owner.getState().checkpoint?.narration.positionMs).toBe(2100);
    setPosition(2700); await owner.pause();
    expect(owner.getState().checkpoint?.narration.positionMs).toBe(2700);
    const calls = (audio.play as jest.Mock).mock.calls.length;
    jest.advanceTimersByTime(6000); await flush();
    expect(audio.play).toHaveBeenCalledTimes(calls);
    await owner.resume();
    expect(audio.play).toHaveBeenLastCalledWith('daisy-garden.intro', expect.any(String), 2700);
  });
  it('read-together works without audio or animation callbacks and replay history survives restart', async () => {
    const { owner, audio } = fixture();
    owner.configure({ readingMode: 'read_together', volume: 0.5, muted: false });
    await owner.load(); await owner.start();
    for (const scene of bibiBellaStory.scenes) {
      await owner.choose(scene.choices[0]!.id, owner.getState().checkpoint!.revision);
      await owner.next(owner.getState().checkpoint!.revision);
    }
    expect(owner.getState().checkpoint?.phase).toBe('complete');
    expect(audio.play).not.toHaveBeenCalled();
    await owner.restart();
    expect(owner.getState().historicalCompleted).toBe(true);
    expect(owner.getState().checkpoint?.sceneId).toBe('daisy-garden');
    expect(owner.getState().checkpoint?.choices).toEqual({});
  });
  it('late save after disposal cannot publish or start speech', async () => {
    const { owner, repository, audio } = fixture();
    await owner.load(); await owner.start();
    const gate = deferred<void>();
    repository.save.mockImplementationOnce(() => gate.promise);
    const choosing = owner.choose('wave', 0);
    owner.dispose(); gate.resolve(); await choosing;
    expect(owner.getState().checkpoint?.phase).toBe('awaiting_input');
    expect(audio.play).toHaveBeenCalledTimes(1);
  });
  it('rejects a prior-run callback even when a restarted run has the same revision', async () => {
    const { owner } = fixture();
    await owner.load(); await owner.start();
    const oldRunId = owner.getState().checkpoint!.runId;
    await owner.restart();
    expect(owner.getState().checkpoint!.revision).toBe(0);
    expect(await owner.choose('wave', 0, oldRunId)).toBe(false);
    expect(owner.getState().checkpoint!.choices).toEqual({});
  });
  it('can leave a failed restore for the map while preserving the recoverable error', async () => {
    const { owner, repository } = fixture();
    repository.load.mockRejectedValueOnce(new Error('Unavailable'));
    expect(await owner.load()).toBe(false);
    expect(await owner.leave()).toBe(true);
    expect(owner.getState().status).toBe('error');
    expect(repository.save).not.toHaveBeenCalled();
    expect(await owner.start()).toBe(true);
    expect(owner.getState().status).toBe('error');
    expect(await owner.retry()).toBe(true);
  });
  it('can leave a failed commit without clearing pending choice or claiming a save', async () => {
    const { owner, repository } = fixture();
    await owner.load(); await owner.start();
    repository.save.mockRejectedValueOnce(new Error('Full'));
    expect(await owner.choose('wave', 0)).toBe(false);
    expect(await owner.leave()).toBe(true);
    expect(repository.save).toHaveBeenCalledTimes(2);
    expect(owner.getState().checkpoint!.choices).toEqual({});
    await owner.start();
    expect(await owner.retry()).toBe(true);
    expect(owner.getState().checkpoint!.choices).toEqual({ 'daisy-garden:hello': 'wave' });
  });
  it.each([{ muted: true, volume: 0.65 }, { muted: false, volume: 0 }])('suppresses automatic and preview speech with $muted mute and $volume gain', async options => {
    jest.useFakeTimers();
    const { owner, audio, repository } = fixture();
    owner.configure({ ...options, readingMode: 'read_to_me' });
    await owner.load(); await owner.start();
    owner.previewChoice('wave'); owner.replayNarration();
    jest.advanceTimersByTime(10000); await flush();
    expect(owner.getState().narrationMuted).toBe(true);
    expect(owner.getState().narrationStatus).toBe('ready');
    expect(audio.play).not.toHaveBeenCalled();
    expect(repository.save).toHaveBeenCalledTimes(1);
    expect(owner.getState().checkpoint!.narration).toEqual({ clipId: 'daisy-garden.intro', positionMs: 0, finished: false });
  });
  it('mute immediately cancels speech, durably keeps its unheard position, and rejects late completion', async () => {
    const { owner, audio, setPosition, emit, real } = fixture();
    await owner.load(); await owner.start(); await flush();
    const token = (audio.play as jest.Mock).mock.calls[0]![1] as string;
    setPosition(1350);
    owner.configure({ muted: true, volume: 0.65, readingMode: 'read_to_me' });
    expect(owner.getState().narrationMuted).toBe(true);
    expect(owner.getState().narrationStatus).toBe('ready');
    expect(audio.setVolume).toHaveBeenLastCalledWith(0);
    expect(audio.pause).toHaveBeenCalled();
    emit({ type: 'ended', clipId: 'daisy-garden.intro', token });
    await flush();
    expect((await real.load('bibi-bella'))!.checkpoint.narration).toEqual({ clipId: 'daisy-garden.intro', positionMs: 1350, finished: false });
    owner.configure({ muted: false, volume: 0.65, readingMode: 'read_to_me' });
    expect(audio.play).toHaveBeenCalledTimes(1);
    expect(owner.listenNarration(0.65)).toBe(true);
    expect(audio.play).toHaveBeenLastCalledWith('daisy-garden.intro', expect.any(String), 1350);
  });
  it('mute waits for a pending audio checkpoint and then saves the newer stopped position', async () => {
    jest.useFakeTimers();
    const { owner, repository, audio, real, setPosition, emit } = fixture();
    await owner.load(); await owner.start();
    const token = (audio.play as jest.Mock).mock.calls[0]![1] as string;
    const gate = deferred<void>();
    repository.save.mockImplementationOnce(async (value, expected) => { await gate.promise; await real.save(value, expected); });
    setPosition(2100); jest.advanceTimersByTime(2000); await flush();
    expect(owner.getState().busy).toBe(true);
    setPosition(2750); owner.configure({ muted: true, volume: 0.65, readingMode: 'read_to_me' });
    emit({ type: 'ended', clipId: 'daisy-garden.intro', token });
    gate.resolve(); await flush();
    expect(owner.getState().status).toBe('ready');
    expect(owner.getState().narrationMuted).toBe(true);
    expect((await real.load('bibi-bella'))!.checkpoint.narration).toEqual({ clipId: 'daisy-garden.intro', positionMs: 2750, finished: false });
  });
  it('queued mute position cannot overwrite a newly committed branch', async () => {
    const { owner, real, setPosition } = fixture();
    await owner.load(); await owner.start();
    setPosition(900); owner.configure({ muted: true, volume: 0.65, readingMode: 'read_to_me' });
    await owner.choose('wave', owner.getState().checkpoint!.revision);
    await flush();
    expect(owner.getState().status).toBe('ready');
    expect((await real.load('bibi-bella'))!.checkpoint.narration).toEqual({ clipId: 'wave.response', positionMs: 0, finished: false });
  });
  it('explicit Listen atomically enables one audible request and keeps subsequent pages in Read to me', async () => {
    const { owner, audio } = fixture();
    owner.configure({ muted: true, volume: 0, readingMode: 'read_together' });
    await owner.load(); await owner.start();
    expect(owner.listenNarration(0.65)).toBe(true);
    expect(audio.setVolume).toHaveBeenLastCalledWith(0.65);
    expect(audio.play).toHaveBeenCalledTimes(1);
    expect(owner.getState().narrationMuted).toBe(false);
    expect(owner.getState().readingMode).toBe('read_to_me');
    expect(owner.listenNarration(0.65)).toBe(false);
    owner.configure({ muted: false, volume: 0.65, readingMode: 'read_to_me' });
    expect(audio.play).toHaveBeenCalledTimes(1);
    await owner.choose('wave', owner.getState().checkpoint!.revision);
    await owner.next(owner.getState().checkpoint!.revision);
    expect(audio.play).toHaveBeenCalledTimes(3);
    expect(audio.play).toHaveBeenLastCalledWith('dewdrop.intro', expect.any(String), 0);
  });
  it('Listen rejects inactive, paused, busy, missing-adapter, and nonpositive gain requests', async () => {
    const { owner, repository } = fixture();
    await owner.load();
    expect(owner.listenNarration(0.65)).toBe(false);
    await owner.start(); owner.showChoices();
    expect(owner.listenNarration(0)).toBe(false);
    expect(owner.listenNarration(Number.NaN)).toBe(false);
    await owner.pause();
    expect(owner.listenNarration(0.65)).toBe(false);
    await owner.resume(); owner.showChoices();
    const gate = deferred<void>(); repository.save.mockImplementationOnce(() => gate.promise);
    const choosing = owner.choose('wave', owner.getState().checkpoint!.revision);
    expect(owner.listenNarration(0.65)).toBe(false);
    gate.resolve(); await choosing;
    const withoutAudio = createStorySessionCoordinator({ load: async () => null, save: async () => undefined });
    owners.push(withoutAudio); await withoutAudio.load(); await withoutAudio.start();
    expect(withoutAudio.listenNarration(0.65)).toBe(false);
  });
});

