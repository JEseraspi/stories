import { forwardRef, type ComponentRef, type ReactNode, useLayoutEffect, useRef, useState } from 'react';
import { Platform, Pressable, type StyleProp, StyleSheet, type ViewStyle } from 'react-native';

import { inkPaint } from '@/ui/art/inkPilot';
import { ButtonSurface } from '@/ui/buttons/ButtonSurface';

type Props = {
  label: string; hint?: string; disabled?: boolean; selected?: boolean;
  layoutRevision: string; onPress: (pointerClick: boolean) => void; children: ReactNode;
  style?: StyleProp<ViewStyle>; testID?: string;
  keyboardFocusOnly?: boolean;
  pressedState?: boolean;
  appearance?: 'paper' | 'ink';
  inkFocus?: boolean;
};

/** Native targets stay still. A touch held across reflow must begin again. */
export const MapPressable = forwardRef<ComponentRef<typeof Pressable>, Props>(function MapPressable({
  label, hint, disabled = false, selected = false, layoutRevision, onPress, children, style, testID,
  keyboardFocusOnly = false, appearance, inkFocus = false, pressedState,
}, ref) {
  const [focused, setFocused] = useState(false);
  const webKeyboardFocus = keyboardFocusOnly && Platform.OS === 'web';
  const touching = useRef(false);
  const cancelled = useRef(false);
  const bounds = useRef('');
  useLayoutEffect(() => { if (touching.current) cancelled.current = true; }, [layoutRevision]);
  useLayoutEffect(() => { if (disabled && touching.current) cancelled.current = true; }, [disabled]);

  return <Pressable ref={ref} testID={testID} accessibilityRole="button" accessibilityLabel={label}
    {...(hint ? { accessibilityHint: hint } : {})}
    aria-pressed={pressedState} accessibilityState={{ disabled, selected }} disabled={disabled}
    onFocus={event => {
      if (!webKeyboardFocus) { setFocused(true); return; }
      const target = event.currentTarget as unknown as { matches?: (selector: string) => boolean };
      setFocused(target.matches?.(':focus-visible') !== false);
    }} onBlur={() => setFocused(false)}
    {...(webKeyboardFocus ? {
      // Keep actual focus (including preview focus return); only its pointer decoration changes.
      onPointerDown: () => setFocused(false),
      onKeyDownCapture: (event: unknown) => {
        const keyEvent = event as { key: string; altKey: boolean; ctrlKey: boolean; metaKey: boolean };
        if (!keyEvent.altKey && !keyEvent.ctrlKey && !keyEvent.metaKey
          && !['Alt', 'Control', 'Meta', 'Shift'].includes(keyEvent.key)) setFocused(true);
      },
    } : {})}
    onPressIn={() => { touching.current = true; cancelled.current = false; }}
    onPressOut={() => { touching.current = false; }}
    onPress={event => {
      // Pointer clicks preview spoken choices. Keyboard and assistive activations choose directly.
      const detail = (event?.nativeEvent as { detail?: number } | undefined)?.detail ?? 0;
      if (!disabled && !cancelled.current) onPress(Platform.OS === 'web' && detail > 0);
      cancelled.current = false;
    }}
    onLayout={event => {
      const { x, y, width, height } = event.nativeEvent.layout;
      const next = `${x}:${y}:${width}:${height}`;
      if (bounds.current !== next && touching.current) cancelled.current = true;
      bounds.current = next;
    }}
    style={({ pressed }) => [styles.target, appearance && styles[appearance], style, webKeyboardFocus && styles.pointerFocus,
      focused && ((inkFocus || appearance || keyboardFocusOnly) ? styles.inkFocus : styles.focus),
      pressed && !disabled && styles.pressed, disabled && styles.disabled]}>
    {appearance && <ButtonSurface flat={appearance} style={StyleSheet.absoluteFill} />}
    {children}
  </Pressable>;
});

const styles = StyleSheet.create({
  target: { minWidth: 56, minHeight: 56, borderRadius: 24, borderWidth: 2, borderColor: 'transparent' },
  paper: { borderRadius: 36, backgroundColor: inkPaint.paper },
  ink: { borderRadius: 36, backgroundColor: inkPaint.indigo },
  pointerFocus: { outlineWidth: 0 },
  inkFocus: { borderColor: inkPaint.focus, outlineColor: inkPaint.focus, outlineStyle: 'solid', outlineWidth: 2, outlineOffset: 2 },
  focus: { borderColor: '#fff9d9', outlineColor: '#fff9d9', outlineStyle: 'solid', outlineWidth: 2, outlineOffset: 3 },
  pressed: { opacity: 0.82 },
  disabled: { opacity: 0.38 },
});
