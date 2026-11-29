import { beforeEach, expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import StoryRoute from '@/app/story';
import { bibiBellaStory } from '@/content/stories/bibiBella';
import { createStoryProgress } from '@/game/storyEngine';

const mockReplace = jest.fn();
const mockWelcome = jest.fn();
const mockSession = {
  status: 'ready', checkpoint: createStoryProgress(bibiBellaStory, 'captured-run').checkpoint,
  historicalCompleted: false, busy: false, error: null, narrationStatus: 'ready',
  narrationMuted: true, readingMode: 'read_to_me',
  start: jest.fn<() => Promise<boolean>>().mockResolvedValue(true),
  pause: jest.fn<() => Promise<boolean>>().mockResolvedValue(true),
  resume: jest.fn(), leave: jest.fn<() => Promise<boolean>>().mockResolvedValue(true),
  restart: jest.fn(), retry: jest.fn(), choose: jest.fn(), next: jest.fn(),
  replayNarration: jest.fn(), listenNarration: jest.fn(), showChoices: jest.fn(), previewChoice: jest.fn(),
};
jest.mock('expo-router', () => ({ useRouter: () => ({ replace: mockReplace, push: jest.fn() }),
  useFocusEffect: (callback: () => void | (() => void)) => require('react').useEffect(callback, [callback]) }));
jest.mock('expo-status-bar', () => ({ StatusBar: () => null }));
jest.mock('@/providers/ProfileProvider', () => ({ useProfile: () => ({ profile: { nickname: 'Mia' } }) }));
jest.mock('@/providers/SettingsProvider', () => ({ useSettings: () => ({ status: 'ready', settings:
  { largerText: false, gentleMotion: true, muted: true, volume: .5, spokenChoices: true } }) }));
jest.mock('@/providers/WelcomeMusicProvider', () => ({ useWelcomeMusic: () => ({ setWelcomeActive: mockWelcome }) }));
jest.mock('@/game/session/StorySessionProvider', () => ({ useStorySession: () => mockSession }));
jest.mock('@/ui/story-player/StoryPlayScreen', () => ({ StoryPlayScreen: (props: {
  onLeave: () => void; onChoose: (id: string, revision: number) => void; spokenChoices: boolean;
  onListen: () => void;
}) => {
  const { View, Pressable, Text } = require('react-native');
  return <View><Pressable accessibilityRole="button" accessibilityLabel="Leave" onPress={props.onLeave} />
    <Pressable accessibilityRole="button" accessibilityLabel="Choose" onPress={() => props.onChoose('wave', 0)} />
    <Pressable accessibilityRole="button" accessibilityLabel="Narrate" onPress={props.onListen} />
    <Text>{props.spokenChoices ? 'Choice help on' : 'Choose directly'}</Text></View>;
} }));
beforeEach(() => { mockSession.leave.mockResolvedValue(true); });

test('route silences welcome music and passes the captured run with choices', async () => {
  await render(<StoryRoute />);
  expect(mockWelcome).toHaveBeenCalledWith(false);
  expect(mockSession.start).not.toHaveBeenCalled();
  expect(screen.getByText('Choose directly')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Choose' }));
  expect(mockSession.choose).toHaveBeenCalledWith('wave', 0, 'captured-run');
});

test('navigation waits for the session safe-exit result', async () => {
  mockSession.leave.mockResolvedValueOnce(false);
  await render(<StoryRoute />);
  await fireEvent.press(screen.getByRole('button', { name: 'Leave' }));
  expect(mockReplace).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: 'Leave' }));
  expect(mockReplace).toHaveBeenCalledWith('/story-map');
});

test('the story listen control requests audible narration through the root session', async () => {
  await render(<StoryRoute />);
  await fireEvent.press(screen.getByRole('button', { name: 'Narrate' }));
  expect(mockSession.listenNarration).toHaveBeenCalledTimes(1);
  expect(mockSession.replayNarration).not.toHaveBeenCalled();
});
