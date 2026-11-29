import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import { act, render, screen } from '@testing-library/react-native';
import { StrictMode, useEffect } from 'react';
import { AppState, type AppStateStatus, Text } from 'react-native';

import { WelcomeMusicProvider, useWelcomeMusic } from '@/providers/WelcomeMusicProvider';
import { SettingsProvider, useSettings } from '@/providers/SettingsProvider';
import { DEFAULT_SETTINGS } from '@/game/settings';
import type { SettingsRepository } from '@/services/settingsRepository.types';
import type { WelcomeMusicAdapter } from '@/services/welcomeMusic.types';

jest.mock('@/services/welcomeMusicAdapter', () => ({ createWelcomeMusicAdapter: jest.fn() }));
jest.mock('@/content/welcomeMusic', () => ({ welcomeMusic: { volume: 0.3, fadeInMs: 0, fadeOutMs: 0 } }));

function adapter() {
  return {
    initialize: jest.fn<WelcomeMusicAdapter['initialize']>(async () => {}),
    play: jest.fn<WelcomeMusicAdapter['play']>(async () => {}),
    pause: jest.fn<WelcomeMusicAdapter['pause']>(),
    setVolume: jest.fn<WelcomeMusicAdapter['setVolume']>(),
    subscribe: () => () => {},
    dispose: jest.fn<WelcomeMusicAdapter['dispose']>(),
  };
}

let current!: ReturnType<typeof useWelcomeMusic>;
let preferences!: ReturnType<typeof useSettings>;
const repository: SettingsRepository = { load: async () => null, save: async () => undefined };
const originalAppState = Object.getOwnPropertyDescriptor(AppState, 'currentState')!;
beforeEach(() => { Object.defineProperty(AppState, 'currentState', { configurable: true, writable: true, value: 'active' }); });
afterEach(() => { Object.defineProperty(AppState, 'currentState', originalAppState); });
function Presentation({ page }: { page: string }) {
  const music = useWelcomeMusic();
  const settings = useSettings();
  const { setWelcomeActive } = music;
  useEffect(() => { current = music; }, [music]);
  useEffect(() => { preferences = settings; }, [settings]);
  useEffect(() => {
    setWelcomeActive(true);
    return () => setWelcomeActive(false);
  }, [setWelcomeActive]);
  return <Text>{page}: {music.status}</Text>;
}

test('root ownership and callbacks survive presentation replacement; lifecycle return stays paused', async () => {
  const audio = adapter();
  const create = jest.fn(() => audio);
  let change!: (state: AppStateStatus) => void;
  const remove = jest.fn();
  jest.spyOn(AppState, 'addEventListener').mockImplementation((event, listener) => {
    if (event === 'change') change = listener;
    return { remove };
  });
  const tree = (page: string) => <SettingsProvider repository={repository}><WelcomeMusicProvider createAdapter={create}><Presentation page={page} /></WelcomeMusicProvider></SettingsProvider>;
  const view = await render(tree('Name'));
  expect(screen.getByText('Name: playing')).toBeOnTheScreen();
  const actions = [current.toggleMusic, current.setWelcomeActive, current.setResting];
  await view.rerender(tree('Home'));
  expect(create).toHaveBeenCalledTimes(1);
  expect(audio.play).toHaveBeenCalledTimes(1);
  expect([current.toggleMusic, current.setWelcomeActive, current.setResting]).toEqual(actions);
  await act(() => change('background'));
  await act(() => change('active'));
  expect(screen.getByText('Home: paused')).toBeOnTheScreen();
  expect(audio.play).toHaveBeenCalledTimes(1);
  await act(() => current.toggleMusic());
  expect(screen.getByText('Home: playing')).toBeOnTheScreen();
  await view.unmount();
  expect(audio.dispose).toHaveBeenCalledTimes(1);
  expect(remove).toHaveBeenCalled();
});

test('StrictMode creates effect-owned adapters and disposes every owner safely', async () => {
  const owners: ReturnType<typeof adapter>[] = [];
  const create = () => { const audio = adapter(); owners.push(audio); return audio; };
  const view = await render(<StrictMode><SettingsProvider repository={repository}><WelcomeMusicProvider createAdapter={create}><Presentation page="Name" /></WelcomeMusicProvider></SettingsProvider></StrictMode>);
  expect(screen.getByText('Name: playing')).toBeOnTheScreen();
  await view.unmount();
  expect(owners.length).toBeGreaterThanOrEqual(1);
  owners.forEach(owner => expect(owner.dispose).toHaveBeenCalledTimes(1));
});

test('toggling the icon during preparation cancels playback and saves the mute preference', async () => {
  const audio = adapter();
  let finish!: () => void;
  audio.initialize.mockReturnValueOnce(new Promise<void>(resolve => { finish = resolve; }));
  const create = () => audio;
  const saved: SettingsRepository = { load: async () => null, save: jest.fn(async () => undefined) };
  await render(<SettingsProvider repository={saved}><WelcomeMusicProvider createAdapter={create}><Presentation page="Name" /></WelcomeMusicProvider></SettingsProvider>);
  expect(current.status).toBe('loading');
  await act(() => current.toggleMusic());
  expect(current.status).toBe('muted');
  expect(preferences.settings.muted).toBe(true);
  await act(() => finish());
  expect(current.status).toBe('muted');
  expect(audio.play).not.toHaveBeenCalled();
  expect(saved.save).toHaveBeenLastCalledWith({ ...DEFAULT_SETTINGS, muted: true });
});

test('shared preferences control gain and mute, and changing them after background never resumes music', async () => {
  const audio = adapter();
  const create = () => audio;
  let change!: (state: AppStateStatus) => void;
  jest.spyOn(AppState, 'addEventListener').mockImplementation((event, listener) => {
    if (event === 'change') change = listener;
    return { remove: jest.fn() };
  });
  const saved: SettingsRepository = { load: async () => ({ ...DEFAULT_SETTINGS, volume: 0.5, musicVolume: 0.4 }), save: jest.fn(async () => undefined) };
  await render(<SettingsProvider repository={saved}><WelcomeMusicProvider createAdapter={create}><Presentation page="Settings" /></WelcomeMusicProvider></SettingsProvider>);
  expect(audio.setVolume).toHaveBeenLastCalledWith(0.2);
  await act(() => preferences.update({ volume: 0.25 }));
  expect(audio.setVolume).toHaveBeenLastCalledWith(0.1);
  await act(() => preferences.update({ muted: true }));
  expect(current.status).toBe('muted');
  expect(audio.setVolume).toHaveBeenLastCalledWith(0);
  await act(() => change('background'));
  await act(() => change('active'));
  await act(() => preferences.update({ muted: false, musicVolume: 0.8 }));
  expect(current.status).toBe('paused');
  expect(audio.play).toHaveBeenCalledTimes(1);
  await act(() => current.toggleMusic());
  expect(current.status).toBe('playing');
  expect(audio.setVolume).toHaveBeenLastCalledWith(0.2);
  await act(() => current.toggleMusic());
  expect(preferences.settings.muted).toBe(true);
  expect(saved.save).toHaveBeenLastCalledWith({ ...DEFAULT_SETTINGS, volume: 0.25, musicVolume: 0.8, muted: true });
});
