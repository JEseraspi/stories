import { expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Animated } from 'react-native';

import { InkPlate } from '@/ui/art/InkPlate';

const hidden = { includeHiddenElements: true };

test('art reveals once after load, even if motion is paused and reenabled', async () => {
  const timing = jest.spyOn(Animated, 'timing');
  await render(<InkPlate scene="opening" motionEnabled />);
  expect(timing).not.toHaveBeenCalled();
  await fireEvent(screen.getByTestId('ink-plate-image', hidden), 'load');
  expect(timing).toHaveBeenCalledTimes(1);
  expect(timing.mock.calls[0]?.[1]).toMatchObject({ toValue: 1, duration: 360 });

  await screen.rerender(<InkPlate scene="opening" />);
  await screen.rerender(<InkPlate scene="opening" motionEnabled />);
  expect(timing).toHaveBeenCalledTimes(1);
});

test('confirmed dewdrop feedback is present but static when motion is disabled', async () => {
  const timing = jest.spyOn(Animated, 'timing');
  await render(<InkPlate scene="dewdrop" />);
  await fireEvent(screen.getByTestId('ink-plate-image', hidden), 'load');
  expect(screen.queryByTestId('ink-dewdrop-feedback', hidden)).toBeNull();
  await screen.rerender(<InkPlate scene="dewdrop" feedback />);
  expect(screen.getByTestId('ink-dewdrop-feedback', hidden)).toBeOnTheScreen();
  expect(timing).not.toHaveBeenCalled();
});

test('the feedback accents animate after a newly committed choice, not on a restored one', async () => {
  const timing = jest.spyOn(Animated, 'timing');
  await render(<InkPlate scene="dewdrop" motionEnabled feedback />);
  expect(timing).not.toHaveBeenCalled();
  await screen.rerender(<InkPlate scene="dewdrop" motionEnabled />);
  await screen.rerender(<InkPlate scene="dewdrop" motionEnabled feedback />);
  expect(timing.mock.calls.map(([, options]) => options.toValue)).toEqual([1.45, 1]);
  await screen.rerender(<InkPlate scene="dewdrop" feedback />);
  await screen.rerender(<InkPlate scene="dewdrop" motionEnabled feedback />);
  expect(timing).toHaveBeenCalledTimes(2);
});

test('the dewdrop accent follows the centered cover crop when the art resizes', async () => {
  await render(<InkPlate scene="dewdrop" feedback />);
  const layout = async (width: number, height: number) => {
    await fireEvent(screen.getByTestId('ink-plate-dewdrop', hidden), 'layout', {
      nativeEvent: { layout: { width, height } },
    });
  };

  await layout(360, 202.5);
  expect(screen.getByTestId('ink-dewdrop-anchor', hidden)).toHaveStyle({ left: 176.25, top: 104 });
  await layout(360, 405);
  expect(screen.getByTestId('ink-dewdrop-anchor', hidden)).toHaveStyle({ left: 185.5, top: 220 });
});
