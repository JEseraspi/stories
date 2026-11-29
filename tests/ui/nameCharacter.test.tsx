import { expect, jest, test } from '@jest/globals';
import * as Skia from '@shopify/react-native-skia';
import { render } from '@testing-library/react-native';
import type { SharedValue } from 'react-native-reanimated';

import { CharacterPoseStrip } from '@/scenes/CharacterPoseStrip';
import { NameFox } from '@/scenes/NameFox';

jest.mock('@shopify/react-native-skia', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  return { Group: jest.fn(({ children }: { children?: import('react').ReactNode }) => React.createElement(View, {}, children)),
    Image: jest.fn(() => null), vec: (x: number, y: number) => ({ x, y }) };
});
jest.mock('@/scenes/CharacterPoseStrip', () => ({ CharacterPoseStrip: jest.fn(() => null) }));

const clock = (value: number) => ({ value }) as SharedValue<number>;
const image = {} as Skia.SkImage;

test('a Name greeting preserves the hidden head trajectory and uses an isolated additive blend', async () => {
  const props = { rect: { x: 0, y: 0, width: 200, height: 200 }, idle: image, closed: image,
    greetingImage: image, curiousImage: image, curiosityClock: clock(0.625),
    breath: clock(1), blink: clock(0.98), greeting: clock(0), idleClock: clock(0.1), motionEnabled: true };
  const { rerender } = await render(<NameFox {...props} />);
  expect(jest.mocked(CharacterPoseStrip).mock.lastCall?.[0].phase.value).toBe(0.625);
  await rerender(<NameFox {...props} greeting={clock(0.5)} />);
  expect(jest.mocked(CharacterPoseStrip).mock.lastCall?.[0].phase.value).toBe(0.625);
  expect(jest.mocked(Skia.Group).mock.calls.some(([group]) => group.layer === true)).toBe(true);
  expect(jest.mocked(Skia.Image).mock.lastCall?.[0]).toMatchObject({ opacity: { value: 0.5 }, blendMode: 'plus' });
  await rerender(<NameFox {...props} greeting={clock(0)} />);
  expect(jest.mocked(CharacterPoseStrip).mock.lastCall?.[0].phase.value).toBe(0.625);
});
