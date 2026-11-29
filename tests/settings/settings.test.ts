import { expect, test } from '@jest/globals';

import { DEFAULT_SETTINGS, decodeSettings, decodeSettingsJson } from '@/game/settings';

test('settings have explicit defaults and a lossless JSON representation', () => {
  expect(decodeSettingsJson(JSON.stringify(DEFAULT_SETTINGS))).toEqual(DEFAULT_SETTINGS);
  expect(DEFAULT_SETTINGS).toMatchObject({ voice: 'warm', volume: 0.65, muted: false, bedtimeMinutes: 0 });
});

test.each([
  null, [], {}, { ...DEFAULT_SETTINGS, schemaVersion: 2 },
  { ...DEFAULT_SETTINGS, volume: -0.01 }, { ...DEFAULT_SETTINGS, musicVolume: 1.01 },
  { ...DEFAULT_SETTINGS, effectsVolume: NaN }, { ...DEFAULT_SETTINGS, volume: Infinity },
  { ...DEFAULT_SETTINGS, muted: 'false' }, { ...DEFAULT_SETTINGS, gentleMotion: null },
  { ...DEFAULT_SETTINGS, captions: 1 }, { ...DEFAULT_SETTINGS, largerText: undefined },
  { ...DEFAULT_SETTINGS, bedtimeMinutes: 20 }, { ...DEFAULT_SETTINGS, bedtimeMinutes: '5' },
  { ...DEFAULT_SETTINGS, readingMode: 'auto' }, { ...DEFAULT_SETTINGS, voice: 'remote' },
  { ...DEFAULT_SETTINGS, unknown: true },
])('damaged or unsupported settings are rejected: %j', value => {
  expect(() => decodeSettings(value)).toThrow();
});
