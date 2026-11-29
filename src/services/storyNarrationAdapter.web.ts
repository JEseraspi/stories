import { Asset } from 'expo-asset';

import { bibiBellaNarration } from '@/content/bibiBellaAudio';

import { CancelledNarrationOperation, type StoryNarrationAdapter, type StoryNarrationClip,
  type StoryNarrationEvent } from './storyNarration.types';

/** Observe the browser play promise so blocked playback stays recoverable. */
export function createStoryNarrationAdapter(
  clips: Readonly<Record<string, StoryNarrationClip>> = bibiBellaNarration,
): StoryNarrationAdapter {
  let media: HTMLAudioElement | undefined;
  let detach: (() => void) | undefined;
  let generation = 0;
  let disposed = false;
  let volume = 0.65;
  const listeners = new Set<(event: StoryNarrationEvent) => void>();

  function pause() {
    generation += 1;
    detach?.();
    detach = undefined;
    const previous = media;
    media = undefined;
    if (!previous) return 0;
    const position = Number.isFinite(previous.currentTime) ? previous.currentTime * 1000 : 0;
    previous.muted = true;
    previous.pause();
    previous.removeAttribute('src');
    previous.load();
    return position;
  }

  return {
    async play(clipId, token, positionMs = 0) {
      pause();
      if (disposed) throw new CancelledNarrationOperation();
      const clip = clips[clipId];
      if (!clip) throw new Error(`Missing bundled narration: ${clipId}`);
      const operation = generation;
      const next = new Audio(Asset.fromModule(clip.source).uri);
      media = next;
      next.preload = 'auto';
      next.loop = false;
      next.volume = volume;
      next.muted = false;
      let seenPlaying = false;
      let finished = false;
      const emit = (type: StoryNarrationEvent['type']) => {
        if (media === next && generation === operation && !disposed) {
          listeners.forEach(listener => listener({ type, clipId, token }));
        }
      };
      const ended = () => { if (!finished) { finished = true; emit('ended'); } };
      const failed = () => emit('error');
      const interrupted = () => {
        // Natural completion dispatches pause before ended; let ended finish
        // the clip instead of saving an interruption at its final position.
        if (seenPlaying && !finished && next.paused && !next.ended) emit('interrupted');
      };
      const playing = () => { seenPlaying = true; };
      next.addEventListener('ended', ended);
      next.addEventListener('error', failed);
      next.addEventListener('pause', interrupted);
      next.addEventListener('playing', playing);
      detach = () => {
        next.removeEventListener('ended', ended);
        next.removeEventListener('error', failed);
        next.removeEventListener('pause', interrupted);
        next.removeEventListener('playing', playing);
      };
      if (positionMs > 0) next.currentTime = Math.min(positionMs, clip.durationMs) / 1000;
      await next.play();
      if (disposed || media !== next || generation !== operation) throw new CancelledNarrationOperation();
      seenPlaying = true;
    },
    getPosition() { return media && Number.isFinite(media.currentTime) ? media.currentTime * 1000 : 0; },
    pause,
    stop() { pause(); },
    setVolume(value) { volume = Math.max(0, Math.min(1, value)); if (media) media.volume = volume; },
    subscribe(listener) { listeners.add(listener); return () => { listeners.delete(listener); }; },
    dispose() { if (disposed) return; disposed = true; listeners.clear(); pause(); },
  };
}
