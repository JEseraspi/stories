import type { Settings } from '@/game/settings';

export type SettingsRepository = {
  load(): Promise<Settings | null>;
  save(settings: Settings): Promise<void>;
};
