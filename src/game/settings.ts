export type Settings = {
  schemaVersion: 1;
  voice: 'warm' | 'gentle';
  volume: number;
  musicVolume: number;
  effectsVolume: number;
  muted: boolean;
  gentleMotion: boolean;
  readingMode: 'read-to-me' | 'read-together';
  captions: boolean;
  spokenChoices: boolean;
  largerText: boolean;
  bedtimeMinutes: 0 | 5 | 10 | 15;
};

export type SettingsPatch = Partial<Omit<Settings, 'schemaVersion'>>;

export const DEFAULT_SETTINGS: Readonly<Settings> = Object.freeze({
  schemaVersion: 1,
  voice: 'warm',
  volume: 0.65,
  musicVolume: 0.3,
  effectsVolume: 0.5,
  muted: false,
  gentleMotion: true,
  readingMode: 'read-to-me',
  captions: true,
  spokenChoices: true,
  largerText: false,
  bedtimeMinutes: 0,
});

/** Reject unsupported or damaged records before any stored preference is replaced. */
export function decodeSettings(value: unknown): Settings {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new Error('Invalid saved settings');
  const record = value as Record<string, unknown>;
  if (record.schemaVersion !== 1) throw new Error('Unsupported saved settings version');
  const keys = Object.keys(DEFAULT_SETTINGS);
  if (Object.keys(record).length !== keys.length || keys.some(key => !Object.hasOwn(record, key))) {
    throw new Error('Invalid saved settings fields');
  }
  if (record.voice !== 'warm' && record.voice !== 'gentle') throw new Error('Invalid saved voice');
  if (record.readingMode !== 'read-to-me' && record.readingMode !== 'read-together') throw new Error('Invalid reading mode');
  for (const key of ['volume', 'musicVolume', 'effectsVolume']) {
    const level = record[key];
    if (typeof level !== 'number' || !Number.isFinite(level) || level < 0 || level > 1) throw new Error('Invalid sound level');
  }
  for (const key of ['muted', 'gentleMotion', 'captions', 'spokenChoices', 'largerText']) {
    if (typeof record[key] !== 'boolean') throw new Error('Invalid saved setting');
  }
  if (![0, 5, 10, 15].includes(record.bedtimeMinutes as number)) throw new Error('Invalid bedtime reminder');
  return { ...record } as Settings;
}

export function decodeSettingsJson(value: string): Settings {
  return decodeSettings(JSON.parse(value) as unknown);
}
