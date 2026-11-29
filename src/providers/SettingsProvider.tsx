import { createContext, type PropsWithChildren, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import type { SettingsPatch } from '@/game/settings';
import { createSettingsCoordinator, initialSettingsState, type SettingsCoordinator, type SettingsState } from '@/services/settingsCoordinator';
import { settingsRepository } from '@/services/settingsRepository';
import type { SettingsRepository } from '@/services/settingsRepository.types';

type SettingsValue = SettingsState & {
  update(patch: SettingsPatch): void;
  retry(): void;
  restoreDefaults(): void;
};

const SettingsContext = createContext<SettingsValue | null>(null);

/** Preferences restore independently so Name and Home never wait on settings storage. */
export function SettingsProvider({ children, repository = settingsRepository }: PropsWithChildren<{ repository?: SettingsRepository }>) {
  const coordinatorRef = useRef<SettingsCoordinator | null>(null);
  const [state, setState] = useState(initialSettingsState);
  useEffect(() => {
    const coordinator = createSettingsCoordinator(repository);
    coordinatorRef.current = coordinator;
    const unsubscribe = coordinator.subscribe(setState);
    coordinator.load();
    return () => {
      coordinatorRef.current = null;
      unsubscribe();
      coordinator.dispose();
    };
  }, [repository]);
  const update = useCallback((patch: SettingsPatch) => coordinatorRef.current?.update(patch), []);
  const retry = useCallback(() => coordinatorRef.current?.retry(), []);
  const restoreDefaults = useCallback(() => coordinatorRef.current?.restoreDefaults(), []);
  const value = useMemo(() => ({ ...state, update, retry, restoreDefaults }), [state, update, retry, restoreDefaults]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const settings = useContext(SettingsContext);
  if (!settings) throw new Error('useSettings requires SettingsProvider');
  return settings;
}
