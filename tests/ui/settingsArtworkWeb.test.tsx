import { expect, jest, test } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { View } from 'react-native';

import { SettingsIcon, SettingsPanelFrame, type SettingsIconName } from '@/ui/settings/SettingsArtwork.web';

// Static browser artwork must render even before CanvasKit can be initialized.
jest.mock('@shopify/react-native-skia', () => { throw new Error('WebGL is unavailable'); });

const names: readonly SettingsIconName[] = ['voice', 'volume', 'language', 'leaf', 'grownups',
  'chevron', 'back', 'play', 'sound', 'check'];
const hidden = { includeHiddenElements: true };

test('all Settings icons render in fixed decorative boxes without loading WebGL', async () => {
  await render(<View>{names.map(name => <SettingsIcon key={name} name={name} size={32} />)}</View>);
  for (const name of names) {
    const icon = screen.getByTestId(`settings-icon-svg-${name}`, hidden);
    expect(icon.props.width).toBe(32);
    expect(icon.props.height).toBe(32);
    expect(icon.props.vbWidth).toBe(24);
    expect(icon.props.vbHeight).toBe(24);
  }
  expect(screen.queryAllByRole('button')).toHaveLength(0);
  expect(screen.queryAllByTestId('mock-skia-canvas', hidden)).toHaveLength(0);
});

test('the paper frame reflows with the real panel without a graphics context', async () => {
  await render(<SettingsPanelFrame width={408} height={680} bodyTop={119} />);
  const frame = screen.getByTestId('settings-panel-svg', hidden);
  expect(frame.props.width).toBe(408);
  expect(frame.props.height).toBe(680);
  expect(frame.props.vbWidth).toBe(408);
  expect(frame.props.vbHeight).toBe(680);
  expect(frame).toHaveStyle({ position: 'absolute', left: 0, top: 0, width: 408, height: 680, flexShrink: 0 });
  await screen.rerender(<SettingsPanelFrame width={460} height={920} bodyTop={140} />);
  expect(screen.getByTestId('settings-panel-svg', hidden).props.width).toBe(460);
  expect(screen.getByTestId('settings-panel-svg', hidden).props.height).toBe(920);
  expect(screen.getByTestId('settings-panel-svg', hidden)).toHaveStyle({ position: 'absolute', width: 460, height: 920, flexShrink: 0 });
  expect(screen.queryAllByRole('button')).toHaveLength(0);
});

test.each([[0, 0], [0, 600], [408, 0], [Number.NaN, 600]])(
  'an unmeasured %i by %i panel does not create invalid SVG dimensions', async (width, height) => {
    await render(<SettingsPanelFrame width={width} height={height} />);
    expect(screen.queryByTestId('settings-panel-svg', hidden)).toBeNull();
  },
);
