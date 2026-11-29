import { expect, jest, test } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { getNameBackgroundTransform } from '@/layout/nameComposition';
import { HomeSceneFallback, NameSceneFallback } from '@/scenes/HomeNameFallback';

// A fallback must not import the renderer that has just become unavailable.
jest.mock('@shopify/react-native-skia', () => { throw new Error('No graphics renderer'); });
jest.mock('@/content/homeAssets', () => ({ homeAssets: {
'home.valley.wide.motion': 2,
  'home.fox.idle': 3, 'home.owl.idle': 4, 'home.star-lantern': 5,
} }));
jest.mock('@/content/nameAssets', () => ({ nameAssets: {
'name.treehouse.wide': 7, 'name.door': 8, 'name.fox.idle': 9,
} }));

const hidden = { includeHiddenElements: true };

test.each([[844, 390], [1366, 768]] as const)(
  'Home retains the bundled backdrop and grounded companions without Skia at %i × %i',
  async (width, height) => {
    await render(<HomeSceneFallback width={width} height={height} bottomInset={24} />);
    const root = screen.getByTestId('home-scene-fallback', hidden);
    expect(root.props.pointerEvents).toBe('none');
    expect(root.props.accessibilityElementsHidden).toBe(true);
    expect(screen.getByTestId('home-fallback-plate', hidden).props.source).toBe(2);
    expect(screen.getByTestId('home-fallback-fox', hidden).props.source).toBe(3);
    expect(screen.getByTestId('home-fallback-owl', hidden).props.source).toBe(4);
    for (const character of ['fox', 'owl']) {
      const rect = StyleSheet.flatten(screen.getByTestId(`home-fallback-${character}-placement`, hidden).props.style);
      expect(rect.top + rect.height * 0.92).toBeCloseTo(height - 24 - 12);
    }
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  },
);

test.each([[844, 390], [1366, 768]] as const)(
  'Name keeps the treehouse, open door and grounded fox without Skia at %i × %i',
  async (width, height) => {
    await render(<NameSceneFallback width={width} height={height} bottomInset={24} />);
    expect(screen.getByTestId('name-fallback-plate', hidden).props.source).toBe(7);
    expect(screen.getByTestId('name-fallback-fox', hidden).props.source).toBe(9);
    const rect = StyleSheet.flatten(screen.getByTestId('name-fallback-fox-placement', hidden).props.style);
    const plate = getNameBackgroundTransform(width, height);
    expect(rect.top + rect.height * 0.92).toBeCloseTo(Math.max(96, plate.y + 780 * plate.scale));
    expect(screen.getByTestId('name-fallback-door', hidden)).toHaveStyle({
      transform: [{ perspective: 306 * plate.scale * 5 }, { rotateY: '-64deg' }],
    });
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  },
);
