import { expect, test } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { BrandLogo } from '@/ui/branding/BrandLogo';
import { brandLogoAspectRatio } from '@/content/brandAssets';

const title = 'Moonlit Tales';
const tagline = 'Bedtime stories for brighter tomorrows';

test('announces one title with a separate live tagline and hides decorative stars', async () => {
  await render(<BrandLogo />);

  expect(screen.getAllByRole('header')).toHaveLength(1);
  expect(screen.getByRole('header', { name: title })).toHaveProp('accessibilityLabel', title);
  expect(screen.getAllByText(tagline)).toHaveLength(1);
  expect(screen.queryByLabelText(`${title} ${tagline}`)).toBeNull();
  expect(screen.queryByText('\u2726')).toBeNull();
  expect(screen.getByText('\u2726', { includeHiddenElements: true })).toBeTruthy();
});

test('a failed logo image retains one readable title and the live tagline', async () => {
  await render(<BrandLogo />);
  await fireEvent(screen.getByRole('header', { name: title }), 'error', {
    nativeEvent: { error: 'The bundled image could not be decoded.' },
  });

  expect(screen.getAllByRole('header')).toHaveLength(1);
  expect(screen.getByRole('header', { name: title })).toHaveTextContent(title);
  expect(screen.getAllByText(title)).toHaveLength(1);
  expect(screen.getAllByText(tagline)).toHaveLength(1);
  expect(screen.queryByText('\u2726')).toBeNull();
});

test('the bundled logo uses a measured display height instead of its intrinsic pixel height', async () => {
  await render(<BrandLogo compact />);
  const logo = screen.getByRole('header', { name: title });
  await fireEvent(logo.parent!, 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 180, height: 170 } } });
  expect(screen.getByRole('header', { name: title })).toHaveStyle({ height: 180 / brandLogoAspectRatio });
  expect(screen.getAllByText(tagline)).toHaveLength(1);
});
