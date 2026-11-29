import Slider from '@react-native-community/slider';
import { useState, type ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, StyleSheet, Switch, Text, View, type ViewStyle } from 'react-native';

import { typography } from '@/ui/typography';

import { SettingsIcon } from './SettingsArtwork';

/** Native focus events supply focus styling on every supported platform. */
export function SettingsPressable({ focusStyle, style, onFocus, onBlur, ...props }: PressableProps & {
  focusStyle: StyleProp<ViewStyle>;
}) {
  const [focused, setFocused] = useState(false);
  return <Pressable {...props}
    onFocus={event => { setFocused(true); onFocus?.(event); }}
    onBlur={event => { setFocused(false); onBlur?.(event); }}
    style={state => [typeof style === 'function' ? style(state) : style, focused && focusStyle]} />;
}

export function SettingsButton({ label, onPress, children, selected = false, disabled = false }: {
  label: string; onPress: () => void; children?: ReactNode; selected?: boolean; disabled?: boolean;
}) {
  return <SettingsPressable accessibilityRole="button" accessibilityLabel={label} focusStyle={styles.focus}
    accessibilityState={{ selected, disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [styles.button, selected && styles.selected,
      pressed && styles.pressed, disabled && styles.disabled]}>
    {children ?? <Text style={styles.buttonText}>{label}</Text>}
  </SettingsPressable>;
}

export function SettingsToggle({ label, value, onChange, children }: {
  label: string; value: boolean; onChange: (value: boolean) => void; children?: ReactNode;
}) {
  return <View style={styles.toggleRow}>
    {children}
    <Text style={styles.toggleLabel}>{label}</Text>
    <Switch accessibilityLabel={label} value={value} onValueChange={onChange}
      trackColor={{ false: '#b6a48e', true: '#eaa628' }} thumbColor={value ? '#fff8d8' : '#fffaef'}
      ios_backgroundColor="#b6a48e" />
  </View>;
}

export function SettingsVolume({ label, value, onChange, compact = false }: {
  label: string; value: number; onChange: (value: number) => void; compact?: boolean;
}) {
  const [dragValue, setDragValue] = useState<number | null>(null);
  const draft = dragValue ?? value;
  return <View style={styles.volumeRow}>
    {compact && <SettingsIcon name="sound" size={24} />}
    <Slider testID={`slider-${label}`} accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(draft * 100), text: `${Math.round(draft * 100)} percent` }}
      style={styles.slider} minimumValue={0} maximumValue={1} step={0.01} value={draft}
      onValueChange={setDragValue} onSlidingComplete={next => { setDragValue(null); onChange(next); }}
      minimumTrackTintColor="#efa919" maximumTrackTintColor="#dfc6a5" thumbTintColor="#fff6c8" />
  </View>;
}

const styles = StyleSheet.create({
  button: { minHeight: 56, minWidth: 56, paddingHorizontal: 16, paddingVertical: 12,
    borderWidth: 1, borderColor: '#dfb77f', borderRadius: 18, backgroundColor: '#ffedce',
    alignItems: 'center', justifyContent: 'center' },
  selected: { borderColor: '#a56b28', backgroundColor: '#ffe0a0', borderWidth: 2 },
  pressed: { backgroundColor: '#f9dba8' }, focus: { outlineColor: '#774218', outlineWidth: 3, outlineOffset: 3 },
  disabled: { opacity: 0.55 },
  buttonText: { ...typography.label, fontSize: 17, color: '#663a25', textAlign: 'center' },
  toggleRow: { flexDirection: 'row', alignItems: 'center', minHeight: 56, gap: 12 },
  toggleLabel: { ...typography.body, color: '#352015', fontSize: 18, flex: 1 },
  volumeRow: { flexDirection: 'row', alignItems: 'center', minHeight: 56, gap: 10 },
  slider: { flex: 1, minHeight: 56 },
});
