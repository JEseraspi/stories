import { expect, jest, test } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { HomeButtonGlow } from '@/scenes/HomeButtonGlow';
import { SceneCanvas } from '@/scenes/SceneCanvas';
import { useAmbientCycle } from '@/scenes/useAmbientCycle';

jest.mock('@/scenes/SceneCanvas', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  return { SceneCanvas: jest.fn(({ children }: { children?: ReactNode }) =>
    React.createElement(View, { testID: 'glow-canvas' }, children)) };
});
jest.mock('@/scenes/useAmbientCycle', () => ({ useAmbientCycle: jest.fn(() => ({ value: 0 })) }));

test('a dormant halo releases its canvas and does not run an ambient clock', async () => {
  await render(<HomeButtonGlow width={280} height={64} active={false} motionEnabled />);
  expect(SceneCanvas).not.toHaveBeenCalled();
  expect(useAmbientCycle).toHaveBeenLastCalledWith(false, 4000, 'loop');
  await screen.rerender(<HomeButtonGlow width={280} height={64} active motionEnabled />);
  expect(screen.getByTestId('glow-canvas')).toBeOnTheScreen();
  await screen.rerender(<HomeButtonGlow width={280} height={64} active={false} motionEnabled />);
  expect(screen.queryByTestId('glow-canvas')).toBeNull();
  expect(useAmbientCycle).toHaveBeenLastCalledWith(false, 4000, 'loop');
});

test('an active reduced-motion halo remains lit without moving motes', async () => {
  await render(<HomeButtonGlow width={280} height={64} active motionEnabled={false} />);
  expect(screen.getByTestId('glow-canvas')).toBeOnTheScreen();
  expect(screen.getAllByTestId('mock-skia-rounded-rect')).toHaveLength(2);
  expect(screen.queryAllByTestId('mock-skia-circle')).toHaveLength(0);
  expect(useAmbientCycle).toHaveBeenLastCalledWith(false, 4000, 'loop');
});
