import { expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import StoryMapRoute from '@/app/story-map';

const mockPush = jest.fn();
const mockBack = jest.fn();
const mockReplace = jest.fn();
const mockCanGoBack = jest.fn(() => true);
const mockMusic = { status: 'playing', toggleMusic: jest.fn(), setWelcomeActive: jest.fn() };
jest.mock('expo-router', () => ({
  useFocusEffect: (callback: () => void | (() => void)) => require('react').useEffect(callback, [callback]),
  useRouter: () => ({ push: mockPush, back: mockBack, replace: mockReplace, canGoBack: mockCanGoBack }),
}));
jest.mock('expo-status-bar', () => ({ StatusBar: () => null }));
jest.mock('@/providers/ProfileProvider', () => ({ useProfile: () => ({ profile: { nickname: 'Mia' } }) }));
jest.mock('@/game/session/StorySessionProvider', () => ({ useStorySession: () => ({ checkpoint: null, historicalCompleted: false }) }));
jest.mock('@/providers/SettingsProvider', () => ({ useSettings: () => ({ settings: { largerText: true } }) }));
jest.mock('@/providers/WelcomeMusicProvider', () => ({ useWelcomeMusic: () => mockMusic }));
jest.mock('@/ui/story-map/StoryMapEntry', () => ({
  __esModule: true,
  default: (props: import('@/ui/story-map/StoryMapScreen').StoryMapScreenProps) => {
    const { Pressable, Text, View } = require('react-native');
    return <View><Text>{props.nickname}</Text><Text>{props.largerText ? 'Larger text' : 'Standard text'}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={props.onBack} />
      <Pressable accessibilityRole="button" accessibilityLabel="Settings" onPress={props.onOpenSettings} />
      {props.musicControl}</View>;
  },
}));

test('route uses root preferences/music and returns to its origin after Settings', async () => {
  const { unmount } = await render(<StoryMapRoute />);
  expect(screen.getByText('Mia')).toBeOnTheScreen();
  expect(screen.getByText('Larger text')).toBeOnTheScreen();
  expect(mockMusic.setWelcomeActive).toHaveBeenCalledWith(true);
  await fireEvent.press(screen.getByRole('button', { name: 'Settings' }));
  expect(mockPush).toHaveBeenCalledWith('/settings');
  await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
  expect(mockReplace).toHaveBeenCalledWith('/');
  expect(mockBack).not.toHaveBeenCalled();
  await unmount();
  expect(mockMusic.setWelcomeActive).toHaveBeenLastCalledWith(false);
});

test('direct map links have a Home fallback', async () => {
  mockCanGoBack.mockReturnValue(false);
  await render(<StoryMapRoute />);
  await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
  expect(mockReplace).toHaveBeenCalledWith('/');
});
