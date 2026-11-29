import { expect, jest, test } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import * as Reanimated from 'react-native-reanimated';

import { LoadingFox } from '@/scenes/LoadingFox';

test('the decorative fox stops its clock for reduced motion and cancels it on unmount', async () => {
  const repeat = jest.spyOn(Reanimated, 'withRepeat');
  const cancel = jest.spyOn(Reanimated, 'cancelAnimation');
  const view = await render(<LoadingFox motionEnabled={false} size={240} />);
  expect(repeat).not.toHaveBeenCalled();
  const fox = screen.getByTestId('loading-fox', { includeHiddenElements: true });
  expect(fox.props.accessibilityElementsHidden).toBe(true);
  expect(fox.props.importantForAccessibility).toBe('no-hide-descendants');
  expect(fox).toHaveStyle({ width: 240, height: 157.5 });

  await view.rerender(<LoadingFox motionEnabled size={240} />);
  expect(repeat).toHaveBeenCalled();
  repeat.mockClear();
  cancel.mockClear();
  await view.rerender(<LoadingFox motionEnabled={false} size={240} />);
  expect(repeat).not.toHaveBeenCalled();
  expect(cancel).toHaveBeenCalled();
  cancel.mockClear();
  await view.unmount();
  expect(cancel).toHaveBeenCalled();
});
