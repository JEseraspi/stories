/** Browser presentation capability only; no persistent preference or story state. */
export function createWebGraphicsSupport(probe: () => boolean) {
  let checked = false;
  let available = false;
  const listeners = new Set<() => void>();
  const publish = (next: boolean) => {
    if (available === next) return;
    available = next;
    listeners.forEach(listener => listener());
  };
  return {
    getSnapshot: () => available,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    check: () => {
      if (checked) return;
      checked = true;
      try { publish(probe()); } catch { publish(false); }
    },
    disable: () => { checked = true; publish(false); },
  };
}

export function probeWebGL() {
  if (typeof document === 'undefined') return false;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  for (const kind of ['webgl2', 'webgl'] as const) {
    try {
      const context = kind === 'webgl2' ? canvas.getContext('webgl2') : canvas.getContext('webgl');
      if (!context || context.isContextLost()) continue;
      // Release the probe immediately; scenery gets its own actual context.
      context.getExtension('WEBGL_lose_context')?.loseContext();
      return true;
    } catch { /* Some browsers throw rather than returning null. */ }
  }
  return false;
}

export function isGraphicsContextError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  return /^Could not (?:create a WebGL context|create a graphics context|create WebGL surface|create surface|get 2D context)$/.test(message);
}

export const webGraphicsSupport = createWebGraphicsSupport(probeWebGL);

let watchingLoss = false;
export function watchWebGraphicsLoss() {
  if (watchingLoss || typeof window === 'undefined') return;
  watchingLoss = true;
  window.addEventListener('webglcontextlost', event => {
    // A detached capability probe deliberately releases its own context.
    if (!(event.target instanceof HTMLCanvasElement) || !event.target.isConnected) return;
    event.preventDefault();
    webGraphicsSupport.disable();
  }, true);
}
