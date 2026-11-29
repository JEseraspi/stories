import { beforeEach, expect, jest, test } from '@jest/globals';
import { Canvas } from '@shopify/react-native-skia';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';

import { SceneCanvas } from '@/scenes/SceneCanvas.web';
import { SceneGraphicsProvider } from '@/scenes/SceneGraphicsContext';
import { webGraphicsSupport } from '@/scenes/webGraphicsSupport';

jest.mock('@shopify/react-native-skia', () => ({ Canvas: jest.fn() }));
jest.mock('@/scenes/webGraphicsSupport', () => {
  const actual = jest.requireActual<typeof import('@/scenes/webGraphicsSupport')>('@/scenes/webGraphicsSupport');
  return { ...actual, watchWebGraphicsLoss: jest.fn(), webGraphicsSupport: {
    getSnapshot: jest.fn(), subscribe: jest.fn(), check: jest.fn(), disable: jest.fn(),
  } };
});

let available = false;
let probeAvailable = true;
const listeners = new Set<() => void>();
const publish = (next: boolean) => {
  if (available === next) return;
  available = next;
  listeners.forEach(listener => listener());
};

beforeEach(() => {
  available = false;
  probeAvailable = true;
  listeners.clear();
  jest.mocked(webGraphicsSupport.getSnapshot).mockImplementation(() => available);
  jest.mocked(webGraphicsSupport.subscribe).mockImplementation(listener => {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  });
  jest.mocked(webGraphicsSupport.check).mockImplementation(() => publish(probeAvailable));
  jest.mocked(webGraphicsSupport.disable).mockImplementation(() => publish(false));
  jest.mocked(Canvas).mockImplementation(({ children, testID }) => {
    if (testID === 'broken-scene') throw new Error('Could not create a WebGL context');
    return <View testID={testID}>{children}</View>;
  });
});

function ScreenWithDraft({ active = true, broken = false }: { active?: boolean; broken?: boolean }) {
  const [draft, setDraft] = useState('');
  return <SceneGraphicsProvider active={active}>
    <TextInput accessibilityLabel="Your nickname" value={draft} onChangeText={setDraft} />
    <SceneCanvas testID="first-scene" fallback={<Text>First static scenery</Text>}>
      <Text>First GPU scenery</Text>
    </SceneCanvas>
    <SceneCanvas testID={broken ? 'broken-scene' : 'second-scene'} fallback={<Text>Second static scenery</Text>}>
      <Text>Second GPU scenery</Text>
    </SceneCanvas>
  </SceneGraphicsProvider>;
}

test('a browser without graphics keeps static scenery and native input usable without mounting a canvas', async () => {
  probeAvailable = false;
  await render(<ScreenWithDraft />);
  expect(Canvas).not.toHaveBeenCalled();
  expect(screen.getByText('First static scenery')).toBeOnTheScreen();
  expect(screen.getByText('Second static scenery')).toBeOnTheScreen();
  await fireEvent.changeText(screen.getByLabelText('Your nickname'), 'Mia');
  expect(screen.getByLabelText('Your nickname').props.value).toBe('Mia');
});

test('supported active scenery renders the actual canvas with its normal children', async () => {
  await render(<ScreenWithDraft />);
  expect(screen.getByTestId('first-scene')).toBeOnTheScreen();
  expect(screen.getByText('First GPU scenery')).toBeOnTheScreen();
  expect(screen.getByText('Second GPU scenery')).toBeOnTheScreen();
  expect(screen.queryByText('First static scenery')).toBeNull();
});

test('hidden routes allocate no canvas and keep draft state when becoming active or hidden again', async () => {
  await render(<ScreenWithDraft active={false} />);
  expect(Canvas).not.toHaveBeenCalled();
  expect(webGraphicsSupport.check).not.toHaveBeenCalled();
  await fireEvent.changeText(screen.getByLabelText('Your nickname'), 'Mia');
  await screen.rerender(<ScreenWithDraft active />);
  expect(screen.getByTestId('first-scene')).toBeOnTheScreen();
  await screen.rerender(<ScreenWithDraft active={false} />);
  expect(screen.queryByTestId('first-scene')).toBeNull();
  expect(screen.getByText('First static scenery')).toBeOnTheScreen();
  expect(screen.getByLabelText('Your nickname').props.value).toBe('Mia');
});

test('a later canvas creation failure falls back across the page without resetting native control state', async () => {
  const errorLog = jest.spyOn(console, 'error').mockImplementation(() => {});
  try {
    await render(<ScreenWithDraft />);
    await fireEvent.changeText(screen.getByLabelText('Your nickname'), 'Mia');
    await screen.rerender(<ScreenWithDraft broken />);
    expect(webGraphicsSupport.disable).toHaveBeenCalled();
    expect(screen.getByText('First static scenery')).toBeOnTheScreen();
    expect(screen.getByText('Second static scenery')).toBeOnTheScreen();
    expect(screen.queryByTestId('first-scene')).toBeNull();
    expect(screen.getByLabelText('Your nickname').props.value).toBe('Mia');
  } finally {
    errorLog.mockRestore();
  }
});

test('an unrelated application error still reaches normal error handling', async () => {
  const errorLog = jest.spyOn(console, 'error').mockImplementation(() => {});
  jest.mocked(Canvas).mockImplementation(() => { throw new Error('Invalid scenery data'); });
  try {
    await expect(render(<ScreenWithDraft />)).rejects.toThrow('Invalid scenery data');
    expect(webGraphicsSupport.disable).not.toHaveBeenCalled();
  } finally {
    errorLog.mockRestore();
  }
});
