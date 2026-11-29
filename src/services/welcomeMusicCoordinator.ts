import type { WelcomeMusicAdapter, WelcomeMusicState, WelcomeMusicStatus } from './welcomeMusic.types';

type Options = { volume?: number; fadeInMs?: number; fadeOutMs?: number };

/** Serialized playback commands with synchronous cancellation of obsolete work. */
export function createWelcomeMusicCoordinator(adapter: WelcomeMusicAdapter, options: Options = {}) {
  let volume = options.volume ?? 0.3;
  const fadeInMs = options.fadeInMs ?? 1200;
  const fadeOutMs = options.fadeOutMs ?? 1500;
  let state: WelcomeMusicState = { status: 'paused', resting: false };
  let active = false;
  let foreground = true;
  let activated = false;
  let muted = false;
  let resumeOnUnmute = false;
  let disposed = false;
  let token = 0;
  let currentVolume = 0;
  let queue: Promise<void> = Promise.resolve();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const listeners = new Set<(state: WelcomeMusicState) => void>();

  function publish(status: WelcomeMusicStatus, resting = state.resting) {
    if (disposed || (state.status === status && state.resting === resting)) return;
    state = { status, resting };
    listeners.forEach(listener => listener(state));
  }

  function cancel() {
    token += 1;
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
  }

  function gain(value: number) {
    currentVolume = value;
    adapter.setVolume(value);
  }

  function stop(status: WelcomeMusicStatus = 'paused') {
    cancel();
    // Pause and cancellation cannot wait behind a pending prepare/play command.
    gain(0);
    adapter.pause();
    publish(status);
  }

  function fade(target: number, duration: number, operation: number, complete?: () => void) {
    const start = Date.now();
    const from = currentVolume;
    const step = () => {
      if (disposed || operation !== token) return;
      const fraction = duration <= 0 ? 1 : Math.min(1, (Date.now() - start) / duration);
      gain(from + (target - from) * fraction);
      if (fraction === 1) {
        timer = undefined;
        complete?.();
      } else {
        timer = setTimeout(step, Math.min(50, duration));
      }
    };
    step();
  }

  function requestPlay() {
    if (disposed || muted || !active || !foreground || state.resting || state.status === 'loading') return;
    cancel();
    const operation = token;
    publish('loading');
    queue = queue.catch(() => {}).then(async () => {
      if (disposed || token !== operation) return;
      try {
        await adapter.initialize();
        if (disposed || token !== operation) return;
        gain(0);
        await adapter.play();
        if (disposed || token !== operation) return;
        publish('playing');
        fade(volume, fadeInMs, operation);
      } catch (error) {
        if (disposed || token !== operation) return;
        const blocked = error instanceof Error && error.name === 'NotAllowedError';
        stop(blocked ? 'paused' : 'error');
      }
    });
  }

  const unsubscribe = adapter.subscribe(event => {
    if (disposed) return;
    resumeOnUnmute = false;
    stop(event.type === 'error' ? 'error' : state.status === 'muted' ? 'muted' : 'paused');
  });

  function setMuted(value: boolean) {
    if (disposed || muted === value) return;
    muted = value;
    if (value) {
      resumeOnUnmute = state.status === 'playing' || state.status === 'loading';
      stop('muted');
    } else {
      const resume = resumeOnUnmute;
      resumeOnUnmute = false;
      if (state.status === 'muted') publish('paused');
      if (resume) requestPlay();
    }
  }

  return {
    getState: () => state,
    subscribe(listener: (next: WelcomeMusicState) => void) {
      listeners.add(listener);
      listener(state);
      return () => { listeners.delete(listener); };
    },
    setWelcomeActive(value: boolean) {
      if (disposed || active === value) return;
      active = value;
      if (!value) {
        resumeOnUnmute = false;
        stop(state.status === 'muted' ? 'muted' : 'paused');
      } else if (!activated) {
        activated = true;
        // Unmuting a stored preference is an explicit action while this first
        // activation is still uninterrupted.
        if (muted && foreground && !state.resting) resumeOnUnmute = true;
        requestPlay();
      }
    },
    setForeground(value: boolean) {
      if (disposed || foreground === value) return;
      foreground = value;
      if (!value) {
        resumeOnUnmute = false;
        stop(state.status === 'muted' ? 'muted' : 'paused');
      }
      // Foreground and route returns deliberately require explicit resume.
    },
    setResting(value: boolean) {
      if (disposed || state.resting === value) return;
      resumeOnUnmute = false;
      const shouldFade = value && state.status === 'playing';
      cancel();
      publish(state.status === 'muted' ? 'muted' : 'paused', value);
      if (shouldFade) {
        fade(0, fadeOutMs, token, () => adapter.pause());
      } else {
        gain(0);
        adapter.pause();
      }
    },
    toggleMusic() {
      if (disposed || !active || !foreground || state.resting) return;
      if (state.status === 'playing' || state.status === 'loading') setMuted(true);
      else {
        setMuted(false);
        requestPlay();
      }
    },
    setMuted,
    setVolume(value: number) {
      if (disposed || !Number.isFinite(value)) return;
      volume = Math.max(0, Math.min(1, value));
      // Gain changes never resume suspended playback or cancel a resting fade.
      if (state.status === 'playing') {
        cancel();
        gain(volume);
      }
    },
    dispose() {
      if (disposed) return;
      cancel();
      disposed = true;
      unsubscribe();
      listeners.clear();
      adapter.dispose();
    },
  };
}

export type WelcomeMusicCoordinator = ReturnType<typeof createWelcomeMusicCoordinator>;
