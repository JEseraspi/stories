import { bibiBellaAssets, bibiBellaCompositionIds, bibiBellaReactionIds } from '@/content/bibiBellaAssets';
import { bibiBellaNarration } from '@/content/bibiBellaAudio';
import { bibiBellaCopy } from '@/content/locales/en/bibiBella';
import { bibiBellaStory } from '@/content/stories/bibiBella';
import { createStoryProgress, reduceStory, validateStory } from '@/game/storyEngine';
import type { StoryEvent, StoryProgress, StorySessionState } from '@/game/storyTypes';

import type { StoryNarrationAdapter } from './storyNarration.types';
import type { StoryProgressRepository, StoryRevision } from './storyProgressRepository.types';

const initialState: StorySessionState = { status: 'loading', checkpoint: null,
  historicalCompleted: false, busy: false, error: null, narrationStatus: 'ready', narrationMuted: false,
  readingMode: 'read_to_me' };
type PendingCommit = { proposed: StoryProgress; expected: StoryRevision | null; speak: boolean };

/** A single serialized owner. Rendering and animation never commit or advance. */
export function createStorySessionCoordinator(repository: StoryProgressRepository,
  narration: StoryNarrationAdapter | null = null,
  createRunId: () => string = () => `bibi-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`) {
  let state = initialState;
  let progress: StoryProgress | null = null;
  let queue: Promise<unknown> = Promise.resolve();
  let pending: PendingCommit | null = null;
  let disposed = false;
  let active = false;
  let playbackSerial = 0;
  let playbackToken: string | null = null;
  let playbackClip: string | null = null;
  let previewing = false;
  let narrationCheckpointTimer: ReturnType<typeof setInterval> | null = null;
  let loading: Promise<boolean> | null = null;
  let pausing: Promise<boolean> | null = null;
  let heldNarration: { runId: string; sceneId: string; clipId: string; positionMs: number } | null = null;
  const listeners = new Set<(value: StorySessionState) => void>();
  const publish = (patch: Partial<StorySessionState>) => {
    if (disposed) return;
    state = { ...state, ...patch }; listeners.forEach(listener => listener(state));
  };
  const serialize = <T>(operation: () => Promise<T>) => {
    const result = queue.then(operation);
    queue = result.catch(() => undefined);
    return result;
  };
  const revisionOf = (value: StoryProgress | null): StoryRevision | null => value
    ? { runId: value.checkpoint.runId, revision: value.checkpoint.revision } : null;
  const stopPlayback = (pause = false) => {
    if (narrationCheckpointTimer !== null) clearInterval(narrationCheckpointTimer);
    narrationCheckpointTimer = null;
    playbackToken = null; playbackClip = null; previewing = false; playbackSerial += 1;
    // Invalidate callbacks before the adapter can synchronously report a stop.
    const positionMs = narration && pause ? narration.pause() : 0;
    if (!pause) narration?.stop();
    publish({ narrationStatus: narration ? 'ready' : 'unavailable' });
    return positionMs;
  };
  const adopt = (value: StoryProgress) => {
    progress = value;
    if (heldNarration?.runId === value.checkpoint.runId && heldNarration.sceneId === value.checkpoint.sceneId && heldNarration.clipId === value.checkpoint.narration.clipId &&
      value.checkpoint.narration.positionMs >= heldNarration.positionMs) heldNarration = null;
    publish({ status: 'ready', checkpoint: value.checkpoint, historicalCompleted: value.historicalCompleted,
      busy: false, error: null });
  };
  const speak = (clipId: string, positionMs = 0, preview = false) => {
    if (!active || progress?.checkpoint.paused || disposed || state.status !== 'ready' || state.busy || state.narrationMuted || !narration) return false;
    stopPlayback();
    const token = `${progress?.checkpoint.runId ?? 'story'}:${playbackSerial}`;
    playbackToken = token; playbackClip = clipId; previewing = preview;
    publish({ narrationStatus: 'loading' });
    void narration.play(clipId, token, positionMs).then(() => {
      if (playbackToken === token && !disposed) publish({ narrationStatus: 'playing' });
    }).catch(() => {
      if (playbackToken !== token || disposed) return;
      stopPlayback();
      publish({ narrationStatus: 'error' });
    });
    if (!preview) narrationCheckpointTimer = setInterval(() => {
      if (disposed || !active || playbackToken !== token || !progress || state.busy || state.status !== 'ready') return;
      const position = narration.getPosition();
      if (!Number.isFinite(position) || position <= progress.checkpoint.narration.positionMs) return;
      const proposed: StoryProgress = { ...progress, checkpoint: { ...progress.checkpoint,
        revision: progress.checkpoint.revision + 1,
        narration: { clipId, positionMs: position, finished: false } } };
      void commit(proposed);
    }, 2000);
    return true;
  };
  const currentPosition = () => {
    if (!progress) return 0;
    const { runId, sceneId, narration: checkpointNarration } = progress.checkpoint;
    return heldNarration?.runId === runId && heldNarration.sceneId === sceneId && heldNarration.clipId === checkpointNarration.clipId
      ? heldNarration.positionMs : checkpointNarration.positionMs;
  };
  const speakCurrent = () => {
    if (progress && state.readingMode === 'read_to_me' && !progress.checkpoint.narration.finished) {
      speak(progress.checkpoint.narration.clipId, currentPosition());
    }
  };
  const performCommit = async (intent: PendingCommit): Promise<boolean> => {
    try {
      await repository.save(intent.proposed, intent.expected);
      if (disposed) return false;
      pending = null; adopt(intent.proposed);
      if (intent.speak) speakCurrent();
      return true;
    } catch {
      if (!disposed) { pending = intent;
        stopPlayback(true);
        publish({ status: 'error', busy: false, error: 'Your place could not be saved. Try again to keep going.' }); }
      return false;
    }
  };
  const commit = (proposed: StoryProgress, shouldSpeak = false) => {
    const intent = { proposed, expected: revisionOf(progress), speak: shouldSpeak };
    publish({ busy: true, error: null });
    return serialize(() => performCommit(intent));
  };
  const retainUnheardPosition = (runId: string, sceneId: string, clipId: string, positionMs: number) => {
    if (!Number.isFinite(positionMs) || positionMs < 0) return;
    heldNarration = { runId, sceneId, clipId, positionMs };
    // Wait for an in-flight periodic save, but never overwrite a later branch.
    void serialize(async () => {
      if (disposed || !progress || state.status !== 'ready' || state.busy ||
        progress.checkpoint.runId !== runId || progress.checkpoint.sceneId !== sceneId || progress.checkpoint.narration.clipId !== clipId) return;
      if (!progress.checkpoint.narration.finished && progress.checkpoint.narration.positionMs === positionMs) return;
      const proposed: StoryProgress = { ...progress, checkpoint: { ...progress.checkpoint,
        revision: progress.checkpoint.revision + 1,
        narration: { clipId, positionMs, finished: false } } };
      publish({ busy: true, error: null });
      await performCommit({ proposed, expected: revisionOf(progress), speak: false });
    });
  };
  const suspendSpeech = () => {
    const checkpoint = progress?.checkpoint;
    const clipId = playbackClip;
    const wasNarration = playbackToken !== null && !previewing && checkpoint?.narration.clipId === clipId;
    const positionMs = stopPlayback(true);
    if (wasNarration && checkpoint && clipId) retainUnheardPosition(checkpoint.runId, checkpoint.sceneId, clipId, positionMs);
  };
  const dispatch = (event: StoryEvent, shouldSpeak = false): Promise<boolean> => {
    if (disposed || state.status !== 'ready' || state.busy || !progress) return Promise.resolve(false);
    const proposed = reduceStory(bibiBellaStory, progress, event);
    if (!proposed) return Promise.resolve(false);
    stopPlayback();
    return commit(proposed, shouldSpeak);
  };
  const load = (): Promise<boolean> => {
    if (loading) return loading;
    publish({ status: 'loading', busy: true, error: null });
    const attempt = serialize(async () => {
      try {
        const contentErrors = validateStory(bibiBellaStory, bibiBellaCopy, bibiBellaCompositionIds, bibiBellaReactionIds);
        const clipIds = [bibiBellaStory.endingTextKey, ...bibiBellaStory.scenes.flatMap(scene => [scene.textKey,
          ...scene.choices.flatMap(choice => [choice.labelKey, choice.responseTextKey])])];
        if (contentErrors.length || !Object.values(bibiBellaAssets).every(Boolean) || clipIds.some(id => !bibiBellaNarration[id])) {
          throw new Error('Story content is incomplete');
        }
        const saved = await repository.load(bibiBellaStory.storyId);
        if (disposed) return false;
        // Restoration never starts audio; the child's Continue is explicit.
        progress = saved;
        publish({ status: 'ready', checkpoint: saved ? { ...saved.checkpoint, paused: true } : null,
          historicalCompleted: saved?.historicalCompleted ?? false, busy: false, error: null,
          narrationStatus: narration ? 'ready' : 'unavailable' });
        active = false;
        return true;
      } catch {
        publish({ status: 'error', busy: false, error: 'Your saved place could not be opened. Try again.' });
        return false;
      }
    });
    loading = attempt;
    void attempt.then(() => { if (loading === attempt) loading = null; });
    return attempt;
  };
  const pause = (): Promise<boolean> => {
    if (pausing) return pausing;
    const wasSpeaking = (state.narrationStatus === 'playing' || state.narrationStatus === 'loading') && !previewing;
    const positionMs = stopPlayback(true);
    active = false;
    const attempt = (async () => {
      await queue;
      if (disposed || !progress || state.status !== 'ready') return !progress && state.status === 'ready';
      if (progress.checkpoint.paused) return true;
      const proposed = reduceStory(bibiBellaStory, progress, { type: 'pause' });
      if (!proposed) return true;
      const checkpoint = wasSpeaking ? { ...proposed.checkpoint,
        narration: { ...proposed.checkpoint.narration, positionMs, finished: false } } : proposed.checkpoint;
      return commit({ ...proposed, checkpoint });
    })();
    pausing = attempt;
    void attempt.then(() => { if (pausing === attempt) pausing = null; });
    return attempt;
  };
  const unsubscribeNarration = narration?.subscribe(event => {
    if (disposed || event.token !== playbackToken || event.clipId !== playbackClip) return;
    if (event.type === 'interrupted') { void pause(); return; }
    if (event.type === 'error') { stopPlayback(); publish({ narrationStatus: 'error' }); return; }
    const preview = previewing;
    const clip = playbackClip;
    stopPlayback();
    const completionSerial = playbackSerial;
    if (!preview) void queue.then(() => {
      if (disposed || !progress || state.busy || state.status !== 'ready' || state.narrationMuted || playbackSerial !== completionSerial || progress.checkpoint.narration.clipId !== clip) return;
      heldNarration = null;
      const proposed: StoryProgress = { ...progress, checkpoint: { ...progress.checkpoint,
        revision: progress.checkpoint.revision + 1,
        narration: { ...progress.checkpoint.narration, positionMs: 0, finished: true } } };
      void commit(proposed);
    });
  });
  return {
    getState: () => state,
    subscribe(listener: (value: StorySessionState) => void) { listeners.add(listener); listener(state); return () => { listeners.delete(listener); }; },
    load,
    async start(storyId = bibiBellaStory.storyId): Promise<boolean> {
      if (storyId !== bibiBellaStory.storyId || disposed || state.busy) return false;
      // A map selection may reopen the recoverable error presentation. It does
      // not claim a successful save or discard its retryable intent.
      if (state.status === 'error') { active = true; return true; }
      if (state.status !== 'ready') return false;
      active = true;
      if (!progress) return commit(createStoryProgress(bibiBellaStory, createRunId()), true);
      if (progress.checkpoint.paused) return dispatch({ type: 'resume' }, true);
      adopt(progress); speakCurrent(); return true;
    },
    restart(): Promise<boolean> {
      if (disposed || state.busy || state.status !== 'ready') return Promise.resolve(false);
      stopPlayback(); active = true;
      return commit(createStoryProgress(bibiBellaStory, createRunId(), progress?.historicalCompleted ?? false), true);
    },
    choose: (choiceId: string, expectedRevision: number, expectedRunId?: string) => dispatch({ type: 'choose', choiceId, expectedRevision,
      ...(expectedRunId !== undefined ? { expectedRunId } : {}) }, true),
    next: (expectedRevision: number, expectedRunId?: string) => dispatch({ type: 'next', expectedRevision,
      ...(expectedRunId !== undefined ? { expectedRunId } : {}) }, true),
    pause,
    async resume(): Promise<boolean> {
      if (disposed || !progress || state.status !== 'ready' || state.busy) return false;
      active = true;
      if (progress.checkpoint.paused) return dispatch({ type: 'resume' }, true);
      adopt(progress); speakCurrent(); return true;
    },
    async leave(): Promise<boolean> {
      if (state.status === 'error') { stopPlayback(true); active = false; return true; }
      const saved = await pause();
      active = false;
      // The prior valid checkpoint/pending intent remains available to Retry.
      // Navigation from an error is allowed without pretending it was saved.
      return saved || state.error !== null;
    },
    async retry(): Promise<boolean> {
      if (disposed || state.busy) return false;
      if (!pending) return load();
      const intent = pending;
      publish({ busy: true, error: null });
      return serialize(async () => {
        try {
          const saved = await repository.load(bibiBellaStory.storyId);
          if (disposed) return false;
          if (saved && JSON.stringify(saved) === JSON.stringify(intent.proposed)) {
            pending = null; adopt(saved); if (intent.speak) speakCurrent(); return true;
          }
          const current = revisionOf(saved);
          if (JSON.stringify(current) !== JSON.stringify(intent.expected)) throw new Error('Conflicting bookmark');
          return performCommit(intent);
        } catch { publish({ status: 'error', busy: false, error: 'Your saved place needs another try. Your last choice is safe.' }); return false; }
      });
    },
    replayNarration() { if (progress && !state.busy && state.status === 'ready') speak(progress.checkpoint.narration.clipId); },
    listenNarration(volume: number): boolean {
      if (disposed || !narration || !active || !progress || progress.checkpoint.paused || state.status !== 'ready' || state.busy ||
        !Number.isFinite(volume) || volume <= 0) return false;
      // A second activation while this line is preparing/playing cannot create
      // another channel. Preference effects use the same mode and do not replay.
      if (playbackToken !== null && !previewing && playbackClip === progress.checkpoint.narration.clipId) return false;
      narration.setVolume(Math.min(1, volume));
      publish({ narrationMuted: false, readingMode: 'read_to_me' });
      return speak(progress.checkpoint.narration.clipId, progress.checkpoint.narration.finished ? 0 : currentPosition());
    },
    showChoices() { stopPlayback(); },
    previewChoice(choiceId: string) {
      if (!progress || state.busy || progress.checkpoint.phase !== 'awaiting_input' || progress.checkpoint.paused) return;
      const scene = bibiBellaStory.scenes.find(item => item.id === progress!.checkpoint.sceneId);
      const choice = scene?.choices.find(item => item.id === choiceId);
      if (choice) speak(choice.labelKey, 0, true);
    },
    configure(options: { readingMode: 'read_to_me' | 'read_together'; volume: number; muted: boolean }) {
      const muted = options.muted || !Number.isFinite(options.volume) || options.volume <= 0;
      const wasMuted = state.narrationMuted;
      const modeChanged = options.readingMode !== state.readingMode;
      narration?.setVolume(muted ? 0 : Math.min(1, options.volume));
      if ((muted || modeChanged) && playbackToken !== null) suspendSpeech();
      publish({ narrationMuted: muted, readingMode: options.readingMode });
      if (modeChanged && options.readingMode === 'read_to_me' && !muted && !wasMuted) speakCurrent();
    },
    dispose() { disposed = true; active = false; playbackToken = null; playbackSerial += 1;
      if (narrationCheckpointTimer !== null) clearInterval(narrationCheckpointTimer);
      unsubscribeNarration?.(); narration?.dispose(); listeners.clear(); },
  };
}

export type StorySessionCoordinator = ReturnType<typeof createStorySessionCoordinator>;
export { initialState as initialStorySessionState };
