import { expect, jest, test } from '@jest/globals';
import { act, render, screen, waitFor } from '@testing-library/react-native';
import { useEffect } from 'react';
import { Text } from 'react-native';

import { DEFAULT_SETTINGS, type Settings } from '@/game/settings';
import { SettingsProvider, useSettings } from '@/providers/SettingsProvider';
import type { SettingsRepository } from '@/services/settingsRepository.types';

let current!: ReturnType<typeof useSettings>;
function Presentation() {
  const settings = useSettings();
  useEffect(() => { current = settings; }, [settings]);
  return <Text>Home remains available: {settings.status}</Text>;
}

test('routes render during restore and preferences survive presentation replacement', async () => {
  let resolve!: (value: Settings) => void;
  const pending = new Promise<Settings>(complete => { resolve = complete; });
  const repository: SettingsRepository = { load: jest.fn(() => pending), save: jest.fn(async () => undefined) };
  const view = await render(<SettingsProvider repository={repository}><Presentation /></SettingsProvider>);
  expect(screen.getByText('Home remains available: loading')).toBeOnTheScreen();
  await act(() => resolve({ ...DEFAULT_SETTINGS, muted: true }));
  expect(current.settings.muted).toBe(true);
  await act(() => current.update({ volume: 0.4 }));
  await waitFor(() => expect(current.saving).toBe(false));
  await view.rerender(<SettingsProvider repository={repository}><Presentation /><Text>Settings</Text></SettingsProvider>);
  expect(repository.load).toHaveBeenCalledTimes(1);
  expect(current.settings).toMatchObject({ muted: true, volume: 0.4 });
  await act(() => current.restoreDefaults());
  await waitFor(() => expect(current.saving).toBe(false));
  expect(current.settings).toEqual(DEFAULT_SETTINGS);
});
