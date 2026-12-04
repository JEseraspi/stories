import { expect, test } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';

import { BrandLogo } from '@/ui/branding/BrandLogo';
import { MoonlitWordmark, wordmarkAspectRatio } from '@/ui/branding/MoonlitWordmark';

const title = 'Moonlit Tales';
const tagline = 'Bedtime stories for brighter tomorrows';

test('announces the SVG wordmark once with a separate live Fraunces tagline', async () => {
  await render(<BrandLogo />);

  expect(screen.getAllByRole('header')).toHaveLength(1);
  expect(screen.getByRole('header', { name: title })).toHaveProp('testID', 'moonlit-wordmark');
  expect(screen.getByText(tagline)).toHaveStyle({ fontFamily: 'Fraunces-Regular' });
});

test('the reusable wordmark scales proportionally and can stand on its own', async () => {
  await render(<MoonlitWordmark maxWidth={180} />);

  expect(screen.getByRole('header', { name: title })).toHaveStyle({ maxWidth: 180, aspectRatio: wordmarkAspectRatio });
  expect(screen.queryByText(tagline)).toBeNull();
});
