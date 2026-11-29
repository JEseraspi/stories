import { createAudioPlayer, setAudioModeAsync, type AudioPlayer, type AudioStatus } from 'expo-audio';

import { bibiBellaNarration } from '@/content/bibiBellaAudio';

import { CancelledNarrationOperation, type StoryNarrationAdapter, type StoryNarrationClip,
  type StoryNarrationEvent } from './storyNarration.types';

let configuration: Promise<void> | undefined;
function configurePlayback() {
  configuration ??= setAudioModeAsync({ allowsRecording: false, playsInSilentMode: false,
    shouldPlayInBackground: false, shouldRouteThroughEarpiece: false, interruptionMode: 'doNotMix' })
    .catch(error => { configuration = undefined; throw error; });
  return configuration;
}

/** Native speech is bundled audio, with no runtime speech synthesis or network. */
export function createStoryNarrationAdapter(
  clips: Readonly<Record<string, StoryNarrationClip>> = bibiBellaNarration,
): StoryNarrationAdapter {
  let player: AudioPlayer | undefined;
  let subscription: { remove(): void } | undefined;
  let generation = 0;
  let disposed = false;
  let volume = 0.65;
  let pending: { resolve(): void; reject(error: Error): void } | undefined;
  const listeners = new Set<(event: StoryNarrationEvent) => void>();

  function pause() {
    generation += 1;
    pending?.reject(new CancelledNarrationOperation());
    pending = undefined;
    subscription?.remove();
    subscription = undefined;
    const previous = player;
    player = undefined;
    if (!previous) return 0;
    const position = Number.isFinite(previous.currentTime) ? previous.currentTime * 1000 : 0;
    // Release on pause to prevent system-interruption auto-resume behind a menu.
    previous.muted = true;
    previous.volume = 0;
    previous.pause();
    previous.remove();
    previous.release();
    return position;
  }

  return {
    async play(clipId, token, positionMs = 0) {
      pause();
      if (disposed) throw new CancelledNarrationOperation();
      const clip = clips[clipId];
      if (!clip) throw new Error(`Missing bundled narration: ${clipId}`);
      const operation = generation;
      await configurePlayback();
      if (disposed || generation !== operation) throw new CancelledNarrationOperation();
      const next = createAudioPlayer(clip.source, { updateInterval: 100,
        keepAudioSessionActive: false, allowsExternalPlayback: false });
      player = next;
      next.muted = true;
      next.volume = 0;
      next.loop = false;
      let seenPlaying = false;
      let finished = false;
      const emit = (type: StoryNarrationEvent['type']) => {
        if (player === next && generation === operation && !disposed) {
          listeners.forEach(listener => listener({ type, clipId, token }));
        }
      };
      subscription = next.addListener('playbackStatusUpdate', (status: AudioStatus) => {
        if (player !== next || generation !== operation || disposed || finished) return;
        if (status.error) {
          pending?.reject(new Error(status.error));
          emit('error');
        } else if (status.mediaServicesDidReset) {
          pending?.reject(new Error('Narration audio was interrupted'));
          emit('interrupted');
        } else if (status.didJustFinish) {
          finished = true;
          pending?.resolve();
          emit('ended');
        } else if (status.playing) {
          seenPlaying = true;
          pending?.resolve();
        } else if (seenPlaying && status.isLoaded && !status.isBuffering) {
          emit('interrupted');
        }
      });
      if (positionMs > 0) await next.seekTo(Math.min(positionMs, clip.durationMs) / 1000);
      if (disposed || generation !== operation) throw new CancelledNarrationOperation();
      await new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => finish(new Error('Narration playback did not start')), 12000);
        function finish(error?: Error) {
          clearTimeout(timeout);
          pending = undefined;
          if (error) reject(error); else resolve();
        }
        pending = { resolve: () => finish(), reject: error => finish(error) };
        try {
          next.volume = volume;
          next.muted = false;
          next.play();
          if (next.playing) { seenPlaying = true; pending?.resolve(); }
        } catch (error) {
          finish(error instanceof Error ? error : new Error(String(error)));
        }
      });
    },
    getPosition() { return player && Number.isFinite(player.currentTime) ? player.currentTime * 1000 : 0; },
    pause,
    stop() { pause(); },
    setVolume(value) { volume = Math.max(0, Math.min(1, value)); if (player) player.volume = volume; },
    subscribe(listener) { listeners.add(listener); return () => { listeners.delete(listener); }; },
    dispose() { if (disposed) return; disposed = true; listeners.clear(); pause(); },
  };
}
