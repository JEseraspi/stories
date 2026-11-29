import { DEFAULT_SETTINGS, decodeSettings, type Settings, type SettingsPatch } from '@/game/settings';

import type { SettingsRepository } from './settingsRepository.types';

export type SettingsState = {
  status: 'loading' | 'ready' | 'error';
  settings: Settings;
  saving: boolean;
  error: string | null;
};

export const initialSettingsState: SettingsState = {
  status: 'loading', settings: { ...DEFAULT_SETTINGS }, saving: false, error: null,
};

/** Serialize durable writes while retaining the most recent local edits for retry. */
export function createSettingsCoordinator(repository: SettingsRepository) {
  let state: SettingsState = { ...initialSettingsState, settings: { ...DEFAULT_SETTINGS } };
  let queue: Promise<unknown> = Promise.resolve();
  let loading = false;
  let writing = false;
  let disposed = false;
  let revision = 0;
  let durableRevision = 0;
  const listeners = new Set<(next: SettingsState) => void>();
  const publish = (patch: Partial<SettingsState>) => {
    if (disposed) return;
    state = { ...state, ...patch };
    listeners.forEach(listener => listener(state));
  };
  const serialize = <T>(operation: () => Promise<T>) => {
    const result = queue.then(operation);
    queue = result.catch(() => undefined);
    return result;
  };

  function load() {
    if (disposed || loading || state.status === 'ready') return;
    loading = true;
    publish({ status: 'loading', error: null });
    void serialize(async () => {
      try {
        const restored = await repository.load();
        publish({ status: 'ready', settings: restored === null ? { ...DEFAULT_SETTINGS } : decodeSettings(restored), error: null });
      } catch {
        publish({ status: 'error', error: 'load' });
      } finally {
        loading = false;
      }
    });
  }

  function save() {
    if (disposed || writing || state.status !== 'ready' || revision === durableRevision) return;
    writing = true;
    publish({ saving: true, error: null });
    void (async () => {
      try {
        while (!disposed && revision !== durableRevision) {
          const currentRevision = revision;
          const snapshot = state.settings;
          await serialize(() => repository.save(snapshot));
          durableRevision = currentRevision;
        }
        publish({ saving: false });
      } catch {
        // Leave the optimistic snapshot intact; Retry saves this latest version.
        publish({ saving: false, error: 'save' });
      } finally {
        writing = false;
      }
    })();
  }

  function update(patch: SettingsPatch) {
    // Failed restoration must never be silently replaced by defaults or edits.
    if (disposed || state.status !== 'ready') return;
    const settings = decodeSettings({ ...state.settings, ...patch });
    if (JSON.stringify(settings) === JSON.stringify(state.settings)) return;
    revision += 1;
    publish({ settings });
    save();
  }

  return {
    getState: () => state,
    subscribe(listener: (next: SettingsState) => void) {
      listeners.add(listener);
      listener(state);
      return () => { listeners.delete(listener); };
    },
    load,
    update,
    retry() { if (state.status === 'error') load(); else save(); },
    restoreDefaults() { update({ ...DEFAULT_SETTINGS }); },
    dispose() { disposed = true; listeners.clear(); },
  };
}

export type SettingsCoordinator = ReturnType<typeof createSettingsCoordinator>;
