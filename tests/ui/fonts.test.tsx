import { expect, jest, test } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { loadAsync } from 'expo-font';
import { Text } from 'react-native';

import { FontProvider } from '@/providers/FontProvider';

jest.mock('expo-font', () => ({ loadAsync: jest.fn() }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 44, bottom: 34, left: 0, right: 0 }),
}));

test('keeps the form unmounted until bundled fonts are ready', async () => {
  let finish!: () => void;
  jest.mocked(loadAsync).mockImplementationOnce(() => new Promise<void>(resolve => { finish = resolve; }));
  await render(<FontProvider><Text>Ready to enter a name</Text></FontProvider>);
  expect(screen.getByRole('status')).toHaveTextContent('Opening Moonlit Tales…');
  expect(screen.queryByText('Ready to enter a name')).toBeNull();
  await act(() => finish());
  expect(screen.getByText('Ready to enter a name')).toBeOnTheScreen();
  expect(screen.queryByRole('status')).toBeNull();
});

test('offers a readable retry after a font error and opens the app on success', async () => {
  jest.mocked(loadAsync).mockRejectedValueOnce(new Error('asset unavailable')).mockResolvedValueOnce(undefined);
  await render(<FontProvider><Text>Story interface</Text></FontProvider>);
  expect(await screen.findByRole('alert')).toHaveTextContent('We couldn’t load the lettering.');
  expect(screen.queryByText('Story interface')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
  expect(await screen.findByText('Story interface')).toBeOnTheScreen();
  expect(screen.queryByRole('alert')).toBeNull();
});

test('ignores a late font completion after the loading boundary unmounts', async () => {
  let finish!: () => void;
  jest.mocked(loadAsync).mockImplementationOnce(() => new Promise<void>(resolve => { finish = resolve; }));
  const view = await render(<FontProvider><Text>Story interface</Text></FontProvider>);
  await view.unmount();
  await act(() => finish());
  expect(screen.queryByText('Story interface')).toBeNull();
});
