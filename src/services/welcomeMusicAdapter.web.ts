import { Asset } from 'expo-asset';

import { welcomeMusic } from '@/content/welcomeMusic';

import { CancelledMusicOperation, type WelcomeMusicAdapter, type WelcomeMusicEvent } from './welcomeMusic.types';

/** The browser play promise is observable here, including autoplay rejection. */
export function createWelcomeMusicAdapter(): WelcomeMusicAdapter {
  let media: HTMLAudioElement | undefined;
  let disposed = false;
  let wantsPlayback = false;
  let volume = 0;
  const listeners = new Set<(event: WelcomeMusicEvent) => void>();
  const emit = (type: WelcomeMusicEvent['type']) => listeners.forEach(listener => listener({ type }));
  const paused = () => { if (wantsPlayback && media?.paused && !disposed) emit('interrupted'); };
  const failed = () => { if (!disposed) emit('error'); };
  const playing = () => {
    if (!wantsPlayback && media) { media.muted = true; media.pause(); }
  };

  function pause() {
    wantsPlayback = false;
    if (media) { media.muted = true; media.pause(); }
  }

  return {
    async initialize() {
      if (disposed) throw new CancelledMusicOperation();
      if (media) return;
      const uri = Asset.fromModule(welcomeMusic.source).uri;
      media = new Audio(uri);
      media.preload = 'auto';
      media.loop = true;
      media.muted = true;
      media.volume = volume;
      media.addEventListener('pause', paused);
      media.addEventListener('error', failed);
      media.addEventListener('playing', playing);
    },
    async play() {
      if (disposed || !media) throw new CancelledMusicOperation();
      wantsPlayback = true;
      media.volume = volume;
      media.muted = false;
      await media.play();
      if (!wantsPlayback || disposed) { pause(); throw new CancelledMusicOperation(); }
    },
    pause,
    setVolume(value) { volume = value; if (media) media.volume = value; },
    subscribe(listener) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      pause();
      listeners.clear();
      if (!media) return;
      media.removeEventListener('pause', paused);
      media.removeEventListener('error', failed);
      media.removeEventListener('playing', playing);
      media.removeAttribute('src');
      media.load();
      media = undefined;
    },
  };
}
