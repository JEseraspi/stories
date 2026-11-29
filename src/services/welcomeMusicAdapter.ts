import { createAudioPlayer, setAudioModeAsync, type AudioPlayer, type AudioStatus } from 'expo-audio';

import { welcomeMusic } from '@/content/welcomeMusic';

import { CancelledMusicOperation, type WelcomeMusicAdapter, type WelcomeMusicEvent } from './welcomeMusic.types';

let configuration: Promise<void> | undefined;
function configurePlayback() {
  configuration ??= setAudioModeAsync({
    allowsRecording: false,
    playsInSilentMode: false,
    shouldPlayInBackground: false,
    shouldRouteThroughEarpiece: false,
    interruptionMode: 'doNotMix',
  }).catch(error => { configuration = undefined; throw error; });
  return configuration;
}

/** Native instances are retained through reflow and Name → Home. A true stop
 * releases the instance: Expo otherwise resumes it after system interruptions. */
export function createWelcomeMusicAdapter(): WelcomeMusicAdapter {
  let player: AudioPlayer | undefined;
  let subscription: { remove(): void } | undefined;
  let disposed = false;
  let generation = 0;
  let position = 0;
  let desiredVolume = 0;
  let wantsPlayback = false;
  let seenPlaying = false;
  let pending: { resolve(): void; reject(error: Error): void } | undefined;
  const listeners = new Set<(event: WelcomeMusicEvent) => void>();
  const emit = (type: WelcomeMusicEvent['type']) => listeners.forEach(listener => listener({ type }));

  function statusChanged(status: AudioStatus) {
    if (disposed) return;
    if (status.error) {
      pending?.reject(new Error(status.error));
      emit('error');
    } else if (status.mediaServicesDidReset) {
      emit('interrupted');
    } else if (status.playing) {
      if (!wantsPlayback) return;
      seenPlaying = true;
      pending?.resolve();
    } else if (wantsPlayback && seenPlaying && status.isLoaded && !status.isBuffering && !status.didJustFinish) {
      emit('interrupted');
    }
  }

  function pause() {
    generation += 1;
    wantsPlayback = false;
    seenPlaying = false;
    pending?.reject(new CancelledMusicOperation());
    pending = undefined;
    subscription?.remove();
    subscription = undefined;
    const previous = player;
    player = undefined;
    if (!previous) return;
    position = previous.currentTime;
    // Silence before registry removal closes the native auto-resume race.
    previous.muted = true;
    previous.volume = 0;
    previous.pause();
    previous.remove();
    previous.release();
  }

  return {
    async initialize() {
      if (disposed) throw new CancelledMusicOperation();
      if (player) return;
      const operation = generation;
      await configurePlayback();
      if (disposed || operation !== generation) throw new CancelledMusicOperation();
      const next = createAudioPlayer(welcomeMusic.source, {
        updateInterval: 100,
        keepAudioSessionActive: false,
        allowsExternalPlayback: false,
      });
      player = next;
      next.muted = true;
      next.volume = 0;
      next.loop = true;
      subscription = next.addListener('playbackStatusUpdate', status => {
        if (player === next && generation === operation) statusChanged(status);
      });
      if (position > 0) await next.seekTo(position);
      if (disposed || generation !== operation) throw new CancelledMusicOperation();
    },
    play() {
      const current = player;
      if (disposed || !current) return Promise.reject(new CancelledMusicOperation());
      wantsPlayback = true;
      return new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => finish(new Error('Music playback did not start')), 12000);
        function finish(error?: Error) {
          clearTimeout(timeout);
          pending = undefined;
          if (error) reject(error);
          else resolve();
        }
        pending = { resolve: () => finish(), reject: error => finish(error) };
        try {
          current.volume = desiredVolume;
          current.muted = false;
          current.play();
          if (current.playing) { seenPlaying = true; pending?.resolve(); }
        } catch (error) {
          finish(error instanceof Error ? error : new Error(String(error)));
        }
      });
    },
    pause,
    setVolume(volume) {
      desiredVolume = volume;
      if (player) player.volume = volume;
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      listeners.clear();
      pause();
    },
  };
}
