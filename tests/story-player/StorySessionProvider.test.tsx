import { beforeEach, expect, jest, test } from '@jest/globals';
import { act, render, waitFor } from '@testing-library/react-native';
import { useEffect } from 'react';
import { AppState, type AppStateStatus, Text, View } from 'react-native';

import { StorySessionProvider, useStorySession } from '@/game/session/StorySessionProvider';
import { DEFAULT_SETTINGS as mockSettings, type Settings, type SettingsPatch } from '@/game/settings';
import type { StoryNarrationAdapter } from '@/services/storyNarration.types';
import { createStoryProgressRepository } from '@/services/storyProgressRepository.web';

let mockSettingsStatus: 'loading' | 'ready' | 'error' = 'ready';
let mockSavedSettings: Settings = { ...mockSettings };
const mockUpdateSettings = jest.fn<(patch: SettingsPatch) => void>();
jest.mock('@/providers/SettingsProvider', () => ({ useSettings: () => ({ status: mockSettingsStatus,
  settings: mockSavedSettings, update: mockUpdateSettings }) }));
jest.mock('@/services/storyNarrationAdapter', () => ({ createStoryNarrationAdapter: jest.fn() }));
beforeEach(() => { mockSettingsStatus = 'ready'; mockSavedSettings = { ...mockSettings }; mockUpdateSettings.mockReset(); });

let session!: ReturnType<typeof useStorySession>;
function ReadingPanel({ variant }: { variant: string }) {
  const current = useStorySession();
  useEffect(() => { session = current; }, [current]);
  return <View><Text>{variant}</Text><Text>{current.checkpoint?.sceneId ?? current.status}</Text></View>;
}
function fixture() {
  const values = new Map<string, string>();
  const repository = createStoryProgressRepository(() => ({ getItem: key => values.get(key) ?? null,
    setItem: (key, value) => { values.set(key, value); } }));
  const audio: StoryNarrationAdapter = { play: jest.fn(async () => undefined), getPosition: () => 1200,
    pause: jest.fn(() => 1200), stop: jest.fn(), setVolume: jest.fn(), subscribe: () => () => undefined,
    dispose: jest.fn() };
  const createNarration = jest.fn(() => audio);
  return { repository, audio, createNarration };
}
test('replacing route/layout children retains session, committed choice, and audio owner', async () => {
  const { repository, audio, createNarration } = fixture();
  const view = await render(<StorySessionProvider repository={repository} createNarration={createNarration}>
    <ReadingPanel key="wide" variant="wide" /></StorySessionProvider>);
  await waitFor(() => expect(session.status).toBe('ready'));
  await act(async () => { await session.start(); await session.choose('wave', session.checkpoint?.revision ?? 0); });
  const before = session.checkpoint;
  const calls = (audio.play as jest.Mock).mock.calls.length;
  await view.rerender(<StorySessionProvider repository={repository} createNarration={createNarration}>
    <ReadingPanel key="compact" variant="compact" /></StorySessionProvider>);
  expect(session.checkpoint).toEqual(before);
  expect(createNarration).toHaveBeenCalledTimes(1);
  expect(audio.play).toHaveBeenCalledTimes(calls);
});
test('backgrounding pauses and saves while foreground return waits for Continue', async () => {
  const { repository, audio, createNarration } = fixture();
  let appChange!: (status: AppStateStatus) => void;
  jest.spyOn(AppState, 'addEventListener').mockImplementation((type, listener) => {
    if (type === 'change') appChange = listener as (status: AppStateStatus) => void;
    return { remove: jest.fn() };
  });
  await render(<StorySessionProvider repository={repository} createNarration={createNarration}>
    <ReadingPanel variant="wide" /></StorySessionProvider>);
  await waitFor(() => expect(session.status).toBe('ready'));
  await act(async () => { await session.start(); });
  await act(() => appChange('background'));
  await waitFor(() => expect(session.checkpoint?.paused).toBe(true));
  const playCount = (audio.play as jest.Mock).mock.calls.length;
  await act(() => appChange('active'));
  expect(session.checkpoint?.paused).toBe(true);
  expect(audio.play).toHaveBeenCalledTimes(playCount);
  expect((await repository.load('bibi-bella'))?.checkpoint.narration.positionMs).toBe(1200);
  await act(async () => { await session.resume(); });
  expect(session.checkpoint?.paused).toBe(false);
  expect(audio.play).toHaveBeenLastCalledWith('daisy-garden.intro', expect.any(String), 1200);
});
test('explicit Listen requests audio synchronously before persisting audible Read to me preferences', async () => {
  mockSavedSettings = { ...mockSettings, muted: true, volume: 0, readingMode: 'read-together' };
  const { repository, audio, createNarration } = fixture();
  const order: string[] = [];
  (audio.play as jest.Mock<StoryNarrationAdapter['play']>).mockImplementation(async () => { order.push('play'); });
  mockUpdateSettings.mockImplementation(() => { order.push('save preferences'); });
  const tree = () => <StorySessionProvider repository={repository} createNarration={createNarration}>
    <ReadingPanel variant="wide" /></StorySessionProvider>;
  const view = await render(tree());
  await waitFor(() => expect(session.status).toBe('ready'));
  await act(async () => { await session.start(); });
  expect(session.narrationMuted).toBe(true);
  expect(audio.play).not.toHaveBeenCalled();
  expect(mockUpdateSettings).not.toHaveBeenCalled();
  await act(() => { expect(session.listenNarration()).toBe(true); });
  expect(order).toEqual(['play', 'save preferences']);
  expect(audio.setVolume).toHaveBeenLastCalledWith(mockSettings.volume);
  expect(mockUpdateSettings).toHaveBeenCalledWith({ muted: false, readingMode: 'read-to-me', volume: mockSettings.volume });
  expect(session.narrationMuted).toBe(false);
  mockSavedSettings = { ...mockSavedSettings, muted: false, volume: mockSettings.volume, readingMode: 'read-to-me' };
  await view.rerender(tree());
  expect(audio.play).toHaveBeenCalledTimes(1);
  await act(() => { expect(session.listenNarration()).toBe(false); });
  expect(mockUpdateSettings).toHaveBeenCalledTimes(1);
});
test('pending settings block Listen and write nothing until explicit activation after restoration', async () => {
  mockSettingsStatus = 'loading';
  const { repository, audio, createNarration } = fixture();
  const tree = () => <StorySessionProvider repository={repository} createNarration={createNarration}>
    <ReadingPanel variant="wide" /></StorySessionProvider>;
  const view = await render(tree());
  await waitFor(() => expect(session.status).toBe('ready'));
  await act(async () => { await session.start(); });
  await act(() => { expect(session.listenNarration()).toBe(false); });
  expect(audio.play).not.toHaveBeenCalled();
  expect(mockUpdateSettings).not.toHaveBeenCalled();
  expect(session.narrationMuted).toBe(true);
  mockSettingsStatus = 'ready';
  mockSavedSettings = { ...mockSettings, muted: true, readingMode: 'read-together' };
  await view.rerender(tree());
  expect(audio.play).not.toHaveBeenCalled();
  expect(mockUpdateSettings).not.toHaveBeenCalled();
  await act(() => { expect(session.listenNarration()).toBe(true); });
  expect(audio.play).toHaveBeenCalledTimes(1);
  expect(mockUpdateSettings).toHaveBeenCalledWith({ muted: false, readingMode: 'read-to-me' });
});
