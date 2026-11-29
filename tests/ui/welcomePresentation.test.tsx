import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import { act, render, screen } from '@testing-library/react-native';

import { useSceneActivity } from '@/scenes/useSceneActivity';
import { WelcomePresentation } from '@/ui/name/WelcomePresentation';

const mockShowTransition = jest.fn();
jest.mock('@/providers/PageTransitionProvider', () => ({
  usePageTransition: () => mockShowTransition,
}));
jest.mock('@/scenes/useSceneActivity', () => ({ useSceneActivity: jest.fn() }));
jest.mock('@/ui/home/HomeEntry', () => ({
  __esModule: true,
  default: ({ nickname }: { nickname: string }) => {
    const { Text } = require('react-native');
    return <Text>{`Home: ${nickname}`}</Text>;
  },
}));
jest.mock('@/ui/name/NameEntry', () => ({
  __esModule: true,
  default: ({ saving }: { saving: boolean }) => {
    const { Text } = require('react-native');
    return <Text testID="name-presentation">{saving ? 'Submitting Name' : 'Editing Name'}</Text>;
  },
}));

const submit = async () => true;
const profile = { schemaVersion: 1 as const, nickname: 'Mia' };
const props = { active: true, saving: false, saveError: null, onSubmit: submit };

beforeEach(() => {
  jest.useFakeTimers();
  jest.mocked(useSceneActivity).mockReturnValue({ motionEnabled: true, foreground: true });
});
afterEach(() => { jest.useRealTimers(); });

test('saved Home is available immediately while the outgoing Name feedback finishes', async () => {
  await render(<WelcomePresentation {...props} profile={null} />);
  expect(mockShowTransition).not.toHaveBeenCalled();
  await screen.rerender(<WelcomePresentation {...props} profile={profile} />);
  expect(mockShowTransition).toHaveBeenCalledTimes(1);
  expect(screen.getByText('Home: Mia')).toBeOnTheScreen();
  await screen.rerender(<WelcomePresentation {...props} profile={profile} gentleMotion={false} />);
  expect(mockShowTransition).toHaveBeenCalledTimes(1);
  expect(screen.queryByTestId('name-presentation')).toBeNull();
  expect(screen.getByTestId('name-presentation', { includeHiddenElements: true })).toHaveTextContent('Submitting Name');
  await act(() => jest.advanceTimersByTime(701));
  expect(screen.queryByTestId('name-presentation', { includeHiddenElements: true })).toBeNull();
  expect(screen.getByText('Home: Mia')).toBeOnTheScreen();
});

test('motion off shows saved Home without waiting for a transition timer', async () => {
  jest.mocked(useSceneActivity).mockReturnValue({ motionEnabled: false, foreground: true });
  await render(<WelcomePresentation {...props} profile={null} />);
  await screen.rerender(<WelcomePresentation {...props} profile={profile} />);
  expect(screen.getByText('Home: Mia')).toBeOnTheScreen();
  expect(screen.queryByTestId('name-presentation', { includeHiddenElements: true })).toBeNull();
});

test('backgrounding during the fade settles it and foregrounding cannot restore Name', async () => {
  await render(<WelcomePresentation {...props} profile={null} />);
  await screen.rerender(<WelcomePresentation {...props} profile={profile} />);
  jest.mocked(useSceneActivity).mockReturnValue({ motionEnabled: false, foreground: false });
  await screen.rerender(<WelcomePresentation {...props} profile={profile} />);
  expect(screen.queryByTestId('name-presentation', { includeHiddenElements: true })).toBeNull();
  await act(() => jest.advanceTimersByTime(1));
  jest.mocked(useSceneActivity).mockReturnValue({ motionEnabled: true, foreground: true });
  await screen.rerender(<WelcomePresentation {...props} profile={profile} />);
  expect(screen.queryByTestId('name-presentation', { includeHiddenElements: true })).toBeNull();
});

test('returning profiles never mount a hidden Name presentation', async () => {
  await render(<WelcomePresentation {...props} profile={profile} />);
  expect(screen.getByText('Home: Mia')).toBeOnTheScreen();
  expect(screen.queryByTestId('name-presentation', { includeHiddenElements: true })).toBeNull();
  expect(mockShowTransition).not.toHaveBeenCalled();
});

test('an unfinished or failed name save does not trigger a page transition', async () => {
  await render(<WelcomePresentation {...props} profile={null} saving />);
  expect(mockShowTransition).not.toHaveBeenCalled();
  await screen.rerender(<WelcomePresentation {...props} profile={null} saveError="Please try again" />);
  expect(screen.getByTestId('name-presentation')).toHaveTextContent('Editing Name');
  expect(mockShowTransition).not.toHaveBeenCalled();
});
