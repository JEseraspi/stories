import { expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { createRef, type ComponentRef, useState } from 'react';
import { Platform, TextInput, View } from 'react-native';

import { NameInput } from '@/ui/name/NameInput';

test('native focus, touch, editing, and keyboard callbacks are forwarded once', async () => {
  const focus = jest.fn();
  const blur = jest.fn();
  const touchStart = jest.fn();
  const touchEnd = jest.fn();
  const touchCancel = jest.fn();
  const change = jest.fn();
  const submit = jest.fn();
  await render(<NameInput accessibilityLabel="Nickname" onFocus={focus} onBlur={blur}
    onTouchStart={touchStart} onTouchEnd={touchEnd} onTouchCancel={touchCancel}
    onChangeText={change} onSubmitEditing={submit} value="Mia" returnKeyType="done" />);
  const input = screen.getByLabelText('Nickname');
  await fireEvent(input, 'focus');
  expect(input).toHaveStyle({ minHeight: 60, borderColor: '#8b5c15' });
  await fireEvent(input, 'touchStart');
  await fireEvent(input, 'touchEnd');
  await fireEvent(input, 'touchCancel');
  await fireEvent.changeText(input, 'Mila');
  await fireEvent(input, 'submitEditing');
  await fireEvent(input, 'blur');
  for (const callback of [focus, blur, touchStart, touchEnd, touchCancel, submit]) {
    expect(callback).toHaveBeenCalledTimes(1);
  }
  expect(change).toHaveBeenCalledTimes(1);
  expect(change).toHaveBeenCalledWith('Mila');
  expect(input).toHaveProp('value', 'Mia');
  expect(input).toHaveProp('returnKeyType', 'done');
  expect(input).toHaveStyle({ borderColor: '#ba945d' });
});

test('the forwarded native ref and controlled text survive reflow with no new editing event', async () => {
  const ref = createRef<ComponentRef<typeof TextInput>>();
  const changed = jest.fn();
  function Draft({ width }: { width: number }) {
    const [name, setName] = useState('');
    return <View style={{ width }}>
      <NameInput ref={ref} accessibilityLabel="Nickname"
        value={name} onChangeText={text => { changed(text); setName(text); }} />
    </View>;
  }
  const { rerender } = await render(<Draft width={320} />);
  const nativeRef = ref.current;
  expect(nativeRef).toEqual(expect.objectContaining({ focus: expect.any(Function), blur: expect.any(Function) }));
  await fireEvent.changeText(screen.getByLabelText('Nickname'), 'Zo\u00eb O\u2019Neil');
  await rerender(<Draft width={800} />);
  expect(ref.current).toBe(nativeRef);
  expect(screen.getAllByDisplayValue('Zo\u00eb O\u2019Neil')).toHaveLength(1);
  expect(changed).toHaveBeenCalledTimes(1);
  expect(changed).toHaveBeenCalledWith('Zo\u00eb O\u2019Neil');
});

test('focus and validation feedback override the caller border and preserve the text', async () => {
  const props = { value: 'Mia', accessibilityLabel: 'Nickname', style: { borderColor: '#c99a4d' } };
  const { rerender } = await render(<NameInput {...props} />);
  expect(screen.getByLabelText('Nickname')).toHaveStyle({ borderColor: '#c99a4d' });
  await fireEvent(screen.getByLabelText('Nickname'), 'focus');
  expect(screen.getByLabelText('Nickname')).toHaveStyle({ borderColor: '#8b5c15' });
  await rerender(<NameInput {...props} invalid />);
  expect(screen.getByLabelText('Nickname')).toHaveStyle({
    borderColor: '#993d2f', outlineColor: '#993d2f', backgroundColor: '#fff0e8',
  });
  expect(screen.getByLabelText('Nickname')).toHaveProp('value', 'Mia');
  await fireEvent(screen.getByLabelText('Nickname'), 'blur');
  expect(screen.getByLabelText('Nickname')).toHaveStyle({
    borderColor: '#993d2f', outlineColor: '#993d2f', backgroundColor: '#fff0e8',
  });
  await rerender(<NameInput {...props} />);
  expect(screen.getByLabelText('Nickname')).toHaveStyle({ borderColor: '#c99a4d' });
  expect(screen.getByLabelText('Nickname')).toHaveProp('value', 'Mia');
});

test('web announces invalid state and connects the input to its guidance', async () => {
  jest.replaceProperty(Platform, 'OS', 'web');
  const { rerender } = await render(<NameInput value="Mia" accessibilityLabel="Nickname" descriptionId="nickname-guidance" />);
  const input = screen.getByLabelText('Nickname');
  expect(input).toHaveProp('aria-invalid', false);
  expect(input).toHaveProp('aria-describedby', 'nickname-guidance');
  await rerender(<NameInput value="Mia" accessibilityLabel="Nickname" descriptionId="nickname-guidance" invalid />);
  expect(input).toHaveProp('aria-invalid', true);
  expect(input).toHaveProp('aria-describedby', 'nickname-guidance');
  await rerender(<NameInput value="Mia" accessibilityLabel="Nickname" descriptionId="nickname-guidance" />);
  expect(input).toHaveProp('aria-invalid', false);
});

test('editing can be disabled and restored without changing the controlled text', async () => {
  const changed = jest.fn();
  const { rerender } = await render(<NameInput value="Mia" accessibilityLabel="Nickname" onChangeText={changed} />);
  await rerender(<NameInput editable={false} value="Mia" accessibilityLabel="Nickname" onChangeText={changed} />);
  expect(screen.getByLabelText('Nickname')).toHaveProp('editable', false);
  expect(screen.getByLabelText('Nickname')).toHaveProp('value', 'Mia');
  await rerender(<NameInput editable value="Mia" accessibilityLabel="Nickname" onChangeText={changed} />);
  expect(screen.getByLabelText('Nickname')).toHaveProp('editable', true);
  expect(screen.getByLabelText('Nickname')).toHaveProp('value', 'Mia');
  expect(changed).not.toHaveBeenCalled();
});

test('ink title treatment keeps focus and validation distinct', async () => {
  const props = { value: 'Mia', accessibilityLabel: 'Ink nickname' };
  const { rerender } = await render(<NameInput {...props} inkArt />);
  await fireEvent(screen.getByLabelText('Ink nickname'), 'focus');
  expect(screen.getByLabelText('Ink nickname')).toHaveStyle({ borderColor: '#4c3268' });
  await rerender(<NameInput {...props} inkArt invalid />);
  expect(screen.getByLabelText('Ink nickname')).toHaveStyle({ borderColor: '#993d2f' });
  expect(screen.getByLabelText('Ink nickname')).toHaveProp('value', 'Mia');
});
