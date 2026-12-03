import { forwardRef, type ComponentRef, useState } from 'react';
import { Platform, StyleSheet, TextInput, type TextInputProps, View } from 'react-native';

import { inkPaint } from '@/ui/art/inkPilot';
import { typography } from '@/ui/typography';

export type NameInputProps = TextInputProps & {
  invalid?: boolean;
  inkArt?: boolean;
  descriptionId?: string;
};

/** A static native field with immediate focus and validation feedback. */
export const NameInput = forwardRef<ComponentRef<typeof TextInput>, NameInputProps>(function NameInput({
  invalid = false, inkArt = false, descriptionId, style, onFocus, onBlur, ...inputProps
}, ref) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.root}>
      <TextInput {...inputProps} ref={ref}
        {...(Platform.OS === 'web' ? { 'aria-invalid': invalid, 'aria-describedby': descriptionId } : {})}
        onFocus={event => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={event => {
          setFocused(false);
          onBlur?.(event);
        }}
        style={[styles.input, style, focused && (inkArt ? styles.inkFocus : styles.focused), invalid && styles.invalid]} />
    </View>
  );
});

const styles = StyleSheet.create({
  root: { width: '100%' },
  input: { minHeight: 60, borderRadius: 18, borderWidth: 2, borderColor: '#ba945d', backgroundColor: '#fffaf0',
    ...typography.label, color: '#4c2d21', fontSize: 25, paddingHorizontal: 16, paddingVertical: 12 },
  inkFocus: { borderColor: inkPaint.focus, outlineColor: inkPaint.focus },
  focused: { borderColor: '#8b5c15', outlineColor: '#8b5c15' },
  invalid: { borderColor: '#993d2f', outlineColor: '#993d2f', backgroundColor: '#fff0e8' },
});
