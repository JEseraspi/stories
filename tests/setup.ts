// JS behavior only: these visual adapters do not verify GPU drawing or timing.
jest.mock('react-native-worklets', () => require('react-native-worklets/src/mock'));
jest.mock('react-native-reanimated', () => require('react-native-reanimated/mock'));
jest.mock('@shopify/react-native-skia', () => {
  const React = require('react');
  const { View } = require('react-native');
  const drawing = (name: string) => function Drawing({ children, style }: {
    children?: React.ReactNode; style?: unknown;
  }) {
    return React.createElement(View, { testID: `mock-skia-${name}`, style }, children);
  };
  return { Canvas: drawing('canvas'), RoundedRect: drawing('rounded-rect'), LinearGradient: drawing('linear-gradient'),
    BlurMask: drawing('blur-mask'), Circle: drawing('circle'), Group: drawing('group'), Path: drawing('path'),
    RadialGradient: drawing('radial-gradient'),
    vec: (x: number, y: number) => ({ x, y }) };
});
import { jest } from '@jest/globals';

