import { afterEach, expect, jest, test } from '@jest/globals';

import { createWebGraphicsSupport, isGraphicsContextError, probeWebGL } from '@/scenes/webGraphicsSupport';

const originalDocument = Object.getOwnPropertyDescriptor(globalThis, 'document');

afterEach(() => {
  if (originalDocument) Object.defineProperty(globalThis, 'document', originalDocument);
  else Reflect.deleteProperty(globalThis, 'document');
});

test('a supported capability is probed once and subscribers stop receiving changes after unsubscribe', () => {
  const probe = jest.fn(() => true);
  const support = createWebGraphicsSupport(probe);
  const notify = jest.fn();
  const unsubscribe = support.subscribe(notify);
  expect(support.getSnapshot()).toBe(false);
  support.check();
  support.check();
  expect(probe).toHaveBeenCalledTimes(1);
  expect(support.getSnapshot()).toBe(true);
  expect(notify).toHaveBeenCalledTimes(1);
  unsubscribe();
  support.disable();
  expect(support.getSnapshot()).toBe(false);
  expect(notify).toHaveBeenCalledTimes(1);
});

test.each([false, 'throw'])('an unavailable %s probe remains safely disabled', outcome => {
  const probe = jest.fn(() => {
    if (outcome === 'throw') throw new Error('GPU access denied');
    return false;
  });
  const support = createWebGraphicsSupport(probe);
  expect(() => support.check()).not.toThrow();
  expect(support.getSnapshot()).toBe(false);
  support.check();
  expect(probe).toHaveBeenCalledTimes(1);
});

test('a graphics failure disables every subscriber and later mounts cannot reprobe it back on', () => {
  const probe = jest.fn(() => true);
  const support = createWebGraphicsSupport(probe);
  const first = jest.fn();
  const second = jest.fn();
  support.subscribe(first);
  support.subscribe(second);
  support.check();
  support.disable();
  support.check();
  expect(support.getSnapshot()).toBe(false);
  expect(probe).toHaveBeenCalledTimes(1);
  expect(first).toHaveBeenCalledTimes(2);
  expect(second).toHaveBeenCalledTimes(2);
});

test('a server or browser without a document does not attempt GPU allocation', () => {
  Reflect.deleteProperty(globalThis, 'document');
  expect(probeWebGL()).toBe(false);
});

test('the browser probe tries WebGL after WebGL2 and immediately releases its successful context', () => {
  const loseContext = jest.fn();
  const context = { isContextLost: () => false,
    getExtension: jest.fn((_name: string) => ({ loseContext })) };
  const getContext = jest.fn((kind: string) => kind === 'webgl' ? context : null);
  const canvas = { width: 0, height: 0, getContext };
  const createElement = jest.fn((_tag: string) => canvas);
  Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement } });
  expect(probeWebGL()).toBe(true);
  expect(createElement).toHaveBeenCalledWith('canvas');
  expect(getContext.mock.calls).toEqual([['webgl2'], ['webgl']]);
  expect(canvas.width).toBe(1);
  expect(canvas.height).toBe(1);
  expect(context.getExtension).toHaveBeenCalledWith('WEBGL_lose_context');
  expect(loseContext).toHaveBeenCalledTimes(1);
});

test('a throwing browser context API resolves to unsupported without leaking an exception', () => {
  const getContext = jest.fn(() => { throw new Error('Browser blocked this context'); });
  Object.defineProperty(globalThis, 'document', { configurable: true,
    value: { createElement: () => ({ width: 0, height: 0, getContext }) } });
  expect(probeWebGL()).toBe(false);
  expect(getContext).toHaveBeenCalledTimes(2);
});

test.each(['Could not create a WebGL context', 'Could not create a graphics context',
  'Could not create WebGL surface', 'Could not create surface', 'Could not get 2D context'])('only renderer capability failure is classified: %s', message => {
  expect(isGraphicsContextError(new Error(message))).toBe(true);
});

test('ordinary application errors do not become silent scenery failures', () => {
  for (const error of [new Error('Invalid story data'), new TypeError('Cannot read properties of undefined'),
    new Error('Could not create a WebGL context: invalid application input'), null]) {
    expect(isGraphicsContextError(error)).toBe(false);
  }
});
