import { expect, jest, test } from '@jest/globals';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import WelcomeRoute from '@/app/index';
import type { ChildProfile } from '@/game/profile';
import { Dimensions } from 'react-native';
import { ProfileProvider } from '@/providers/ProfileProvider';

const mockMusic = {
  status: 'playing' as const, resting: false,
  toggleMusic: jest.fn(), setWelcomeActive: jest.fn(), setResting: jest.fn(),
};
const mockPush = jest.fn();
let mockLargerText = false;
jest.mock('@/providers/WelcomeMusicProvider', () => ({ useWelcomeMusic: () => mockMusic }));

jest.mock('expo-router', () => ({
  useFocusEffect: (callback: () => void | (() => void)) => require('react').useEffect(callback, [callback]),
  useRouter: () => ({ push: mockPush }),
}));
jest.mock('@/providers/SettingsProvider', () => ({
  useSettings: () => ({ settings: { gentleMotion: true, largerText: mockLargerText } }),
}));
jest.mock('expo-status-bar', () => ({ StatusBar: () => null }));
jest.mock('@/scenes/NameScene', () => ({ NameScene: () => null }));
jest.mock('@/scenes/HomeScene', () => ({ HomeScene: () => null }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 44, bottom: 34, left: 0, right: 0 }),
}));

test('first launch shows Name; Home appears with the name only after durable saving', async () => {
  let finish!: () => void;
  const repository = {
    load: jest.fn(async (): Promise<ChildProfile | null> => null),
    save: jest.fn<(profile: ChildProfile) => Promise<void>>().mockImplementation(() => new Promise<void>(resolve => { finish = resolve; })),
  };
  await render(<ProfileProvider repository={repository}><WelcomeRoute /></ProfileProvider>);
  await screen.findByRole('button', { name: 'Mute music' });
  const starts = () => mockMusic.setWelcomeActive.mock.calls.filter(([active]) => active === true).length;
  expect(starts()).toBe(1);
  await fireEvent.press(screen.getByRole('button', { name: 'Mute music' }));
  expect(mockMusic.toggleMusic).toHaveBeenCalledTimes(1);
  await fireEvent.changeText(await screen.findByLabelText('Your name or nickname'), '  Mia  ');
  await fireEvent.press(screen.getByRole('button', { name: 'Start my story' }));
  expect(screen.queryByRole('button', { name: 'Play game' })).toBeNull();
  expect(screen.getByRole('button', { name: 'Opening your story…' })).toBeDisabled();
  await act(() => finish());
  expect(await screen.findByText('Welcome back, Mia')).toBeOnTheScreen();
  expect(screen.queryByLabelText('Your name or nickname')).toBeNull();
  expect(repository.save).toHaveBeenCalledWith({ schemaVersion: 1, nickname: 'Mia' });
  expect(screen.getAllByRole('button', { name: 'Mute music' })).toHaveLength(1);
  expect(starts()).toBe(1);
  await waitFor(() => expect(screen.queryByLabelText('Your name or nickname',
    { includeHiddenElements: true })).toBeNull(), { timeout: 1500 });
});

test('a returning profile opens Home without showing or resaving Name', async () => {
  const repository = {
    load: jest.fn(async (): Promise<ChildProfile> => ({ schemaVersion: 1, nickname: 'Zoë' })),
    save: jest.fn(async () => {}),
  };
  await render(<ProfileProvider repository={repository}><WelcomeRoute /></ProfileProvider>);
  expect(await screen.findByText('Welcome back, Zoë')).toBeOnTheScreen();
  expect(screen.queryByLabelText('Your name or nickname')).toBeNull();
  expect(repository.save).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Mute music' })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Play game' }));
  expect(mockPush).toHaveBeenCalledWith('/story-map');
});

test('a failed restore offers retry and never overwrites the unknown saved profile', async () => {
  const repository = {
    load: jest.fn<() => Promise<ChildProfile | null>>().mockRejectedValueOnce(new Error('unavailable')).mockResolvedValueOnce(null),
    save: jest.fn(async () => {}),
  };
  await render(<ProfileProvider repository={repository}><WelcomeRoute /></ProfileProvider>);
  expect(await screen.findByRole('alert')).toHaveTextContent('We couldn’t open your saved name.');
  expect(screen.queryByLabelText('Your name or nickname')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Mute music' })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
  expect(await screen.findByLabelText('Your name or nickname')).toBeOnTheScreen();
  expect(repository.save).not.toHaveBeenCalled();
});

test('Larger text reaches Name and Home and preserves access to the compact actions', async () => {
  mockLargerText = true;
  Dimensions.set({ window: { width: 568, height: 320, scale: 2, fontScale: 1 } });
  try {
    const repository = {
      load: jest.fn(async (): Promise<ChildProfile | null> => null),
      save: jest.fn(async () => {}),
    };
    await render(<ProfileProvider repository={repository}><WelcomeRoute /></ProfileProvider>);
    const input = await screen.findByLabelText('Your name or nickname');
    expect(input).toHaveStyle({ fontSize: 25 * 1.16 });
    await fireEvent.changeText(input, 'Mia');
    await fireEvent.press(screen.getByRole('button', { name: 'Start my story' }));
    expect(await screen.findByText('Welcome back, Mia')).toHaveStyle({ fontSize: 18 * 1.16 });
    expect(screen.getByRole('button', { name: 'Play game' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Settings' })).toBeEnabled();
  } finally {
    mockLargerText = false;
    Dimensions.set({ window: { width: 844, height: 390, scale: 2, fontScale: 1 } });
  }
});
