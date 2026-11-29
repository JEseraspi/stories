import { expect, jest, test } from '@jest/globals';
import { act, render, screen, waitFor } from '@testing-library/react-native';
import { useEffect } from 'react';
import { Text } from 'react-native';

import type { ChildProfile } from '@/game/profile';
import { ProfileProvider, useProfile } from '@/providers/ProfileProvider';
import type { ProfileRepository } from '@/services/profileRepository.types';

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<T>((complete, fail) => { resolve = complete; reject = fail; });
  return { promise, resolve, reject };
}

let current!: ReturnType<typeof useProfile>;
function Presentation() {
  const profile = useProfile();
  useEffect(() => { current = profile; }, [profile]);
  return <Text>{profile.status === 'ready' ? profile.profile ? `Home: ${profile.profile.nickname}` : 'Name page' : profile.status}</Text>;
}

test('restore gates presentation and returning users go directly to their named Home', async () => {
  const restore = deferred<ChildProfile | null>();
  const repository: ProfileRepository = { load: jest.fn(() => restore.promise), save: jest.fn(async () => undefined) };
  await render(<ProfileProvider repository={repository}><Presentation /></ProfileProvider>);
  expect(screen.getByText('loading')).toBeOnTheScreen();
  await act(() => restore.resolve({ schemaVersion: 1, nickname: 'Mia' }));
  expect(screen.getByText('Home: Mia')).toBeOnTheScreen();
  expect(screen.queryByText('Name page')).toBeNull();
  expect(repository.save).not.toHaveBeenCalled();
});

test('first launch stays on Name until the one guarded save has succeeded', async () => {
  const write = deferred<void>();
  const repository: ProfileRepository = { load: jest.fn(async () => null), save: jest.fn(() => write.promise) };
  await render(<ProfileProvider repository={repository}><Presentation /></ProfileProvider>);
  await waitFor(() => expect(screen.getByText('Name page')).toBeOnTheScreen());
  let first!: Promise<boolean>;
  let duplicate!: Promise<boolean>;
  await act(() => {
    first = current.saveNickname('  María  ');
    duplicate = current.saveNickname('Different name');
  });
  expect(duplicate).toBe(first);
  expect(current.saving).toBe(true);
  expect(screen.getByText('Name page')).toBeOnTheScreen();
  expect(repository.save).toHaveBeenCalledTimes(1);
  await act(async () => { write.resolve(); expect(await first).toBe(true); });
  expect(screen.getByText('Home: María')).toBeOnTheScreen();
  expect(current.saving).toBe(false);
});

test('failed save keeps the existing profile and permits retry', async () => {
  const repository: ProfileRepository = {
    load: jest.fn(async () => ({ schemaVersion: 1 as const, nickname: 'Mia' })),
    save: jest.fn<ProfileRepository['save']>().mockRejectedValueOnce(new Error('Disk full')).mockResolvedValue(undefined),
  };
  await render(<ProfileProvider repository={repository}><Presentation /></ProfileProvider>);
  await waitFor(() => expect(screen.getByText('Home: Mia')).toBeOnTheScreen());
  await act(async () => expect(await current.saveNickname('María')).toBe(false));
  expect(current.error).toBe('save');
  expect(current.saving).toBe(false);
  expect(screen.getByText('Home: Mia')).toBeOnTheScreen();
  await act(async () => expect(await current.saveNickname('María')).toBe(true));
  expect(screen.getByText('Home: María')).toBeOnTheScreen();
});

test('restore failure is explicit and retry never resets saved data', async () => {
  const repository: ProfileRepository = {
    load: jest.fn<ProfileRepository['load']>().mockRejectedValueOnce(new Error('Unavailable')).mockResolvedValue({ schemaVersion: 1, nickname: 'Mia' }),
    save: jest.fn(async () => undefined),
  };
  await render(<ProfileProvider repository={repository}><Presentation /></ProfileProvider>);
  await waitFor(() => expect(screen.getByText('error')).toBeOnTheScreen());
  expect(current.error).toBe('load');
  expect(screen.queryByText('Name page')).toBeNull();
  await act(() => current.retry());
  await waitFor(() => expect(screen.getByText('Home: Mia')).toBeOnTheScreen());
  expect(repository.save).not.toHaveBeenCalled();
});

test('invalid input cannot publish a profile and a late save after unmount settles safely', async () => {
  const write = deferred<void>();
  const repository: ProfileRepository = { load: jest.fn(async () => null), save: jest.fn(() => write.promise) };
  const view = await render(<ProfileProvider repository={repository}><Presentation /></ProfileProvider>);
  await waitFor(() => expect(current.status).toBe('ready'));
  await act(async () => expect(await current.saveNickname(' ')).toBe(false));
  expect(repository.save).not.toHaveBeenCalled();
  let result!: Promise<boolean>;
  await act(() => { result = current.saveNickname('Mia'); });
  await view.unmount();
  write.resolve();
  expect(await result).toBe(true);
  expect(repository.save).toHaveBeenCalledTimes(1);
});
