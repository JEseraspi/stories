import Slider from '@react-native-community/slider';
import { useState, type ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, StyleSheet, Switch, Text, View, type ViewStyle } from 'react-native';

import { inkPaint } from '@/ui/art/inkPilot';
import { largerTextMultiplier, typography } from '@/ui/typography';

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

export function SettingsButton({ label, onPress, children, selected = false, disabled = false, inkArt = false, largerText = false, compact = false }: {
  label: string; onPress: () => void; children?: ReactNode; selected?: boolean; disabled?: boolean; inkArt?: boolean; largerText?: boolean; compact?: boolean;
}) {
  return <SettingsPressable accessibilityRole="button" accessibilityLabel={label} focusStyle={inkArt ? styles.inkFocus : styles.focus}
    accessibilityState={{ selected, disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [styles.button, inkArt && styles.inkButton, compact && styles.compactButton, selected && (inkArt ? styles.inkSelected : styles.selected),
      pressed && (inkArt ? styles.inkPressed : styles.pressed), disabled && styles.disabled]}>
    {children ?? <Text style={[styles.buttonText, inkArt && styles.inkText, largerText && { fontSize: 17 * largerTextMultiplier }]}>{label}</Text>}
  </SettingsPressable>;
}

export function SettingsToggle({ label, value, onChange, children, inkArt = false, largerText = false, fontSize, lastRow = false }: {
  fontSize?: number; lastRow?: boolean; label: string; value: boolean; onChange: (value: boolean) => void; children?: ReactNode; inkArt?: boolean; largerText?: boolean;
}) {
  const size = fontSize ?? (largerText ? 21 : 18);
  if (inkArt) return <SettingsPressable accessibilityRole="switch" accessibilityLabel={label}
    aria-checked={value} accessibilityState={{ checked: value }} onPress={() => onChange(!value)} focusStyle={styles.inkFocus}
    style={({ pressed }) => [styles.inkToggle, fontSize !== undefined && styles.paperRow, lastRow && styles.lastRow, pressed && styles.inkPressed]}>
    {children && <View style={{ width: size * 1.6, alignItems: 'center' }}>{children}</View>}
    <Text accessible={false} style={[styles.toggleLabel, styles.inkText, typography.heading, { fontSize: size }]}>{label}</Text>
    <View accessible={false} style={[styles.track, { width: size * 2.65, height: size * 1.32, borderRadius: size }, value && styles.trackOn]}>
      <View style={[styles.thumb, { width: size * 1.04, height: size * 1.04, borderRadius: size }]} />
    </View>
  </SettingsPressable>;
  return <View style={styles.toggleRow}>
    {children}
    <Text style={[styles.toggleLabel, inkArt && styles.inkText, largerText && { fontSize: 18 * largerTextMultiplier }]}>{label}</Text>
    <Switch accessibilityLabel={label} value={value} onValueChange={onChange}
      trackColor={inkArt ? { false: inkPaint.trackOff, true: inkPaint.indigo } : { false: '#b6a48e', true: '#eaa628' }}
      thumbColor={inkArt ? inkPaint.light : value ? '#fff8d8' : '#fffaef'}
      ios_backgroundColor={inkArt ? inkPaint.trackOff : '#b6a48e'} />
  </View>;
}

export function SettingsVolume({ label, value, onChange, compact = false, inkArt = false }: {
  label: string; value: number; onChange: (value: number) => void; compact?: boolean; inkArt?: boolean;
}) {
  const [dragValue, setDragValue] = useState<number | null>(null);
  const draft = dragValue ?? value;
  return <View style={styles.volumeRow}>
    {compact && <SettingsIcon name="sound" size={24} color={inkArt ? inkPaint.accent : '#855732'} />}
    <Slider testID={`slider-${label}`} accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(draft * 100), text: `${Math.round(draft * 100)} percent` }}
      style={styles.slider} minimumValue={0} maximumValue={1} step={0.01} value={draft}
      onValueChange={setDragValue} onSlidingComplete={next => { setDragValue(null); onChange(next); }}
      minimumTrackTintColor={inkArt ? inkPaint.indigo : '#efa919'}
      maximumTrackTintColor={inkArt ? inkPaint.trackOff : '#dfc6a5'}
      thumbTintColor={inkArt ? inkPaint.indigo : '#fff6c8'} />
  </View>;
}

const styles = StyleSheet.create({
  button: { minHeight: 56, minWidth: 56, paddingHorizontal: 16, paddingVertical: 12,
    borderWidth: 1, borderColor: '#dfb77f', borderRadius: 18, backgroundColor: '#ffedce',
    alignItems: 'center', justifyContent: 'center' },
  selected: { borderColor: '#a56b28', backgroundColor: '#ffe0a0', borderWidth: 2 },
  pressed: { backgroundColor: '#f9dba8' }, focus: { outlineColor: '#774218', outlineWidth: 3, outlineOffset: 3 },
  inkButton: { backgroundColor: inkPaint.light, borderColor: inkPaint.border },
  compactButton: { minHeight: 44, paddingVertical: 8 },
  inkSelected: { backgroundColor: inkPaint.selected, borderColor: inkPaint.focus, borderWidth: 2 },
  inkPressed: { backgroundColor: inkPaint.tint },
  inkText: { color: inkPaint.pencil },
  inkFocus: { outlineColor: inkPaint.focus, outlineWidth: 3, outlineOffset: 2 },
  disabled: { opacity: 0.55 },
  buttonText: { ...typography.label, fontSize: 17, color: '#663a25', textAlign: 'center' },
  inkToggle: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4,
    borderBottomWidth: 1, borderColor: '#c9b9c4' },
  paperRow: { flexGrow: 1 },
  lastRow: { borderBottomWidth: 0 },
  track: { justifyContent: 'center', width: 42, height: 24, borderRadius: 12, padding: 2, borderWidth: 1, alignItems: 'flex-start',
    borderColor: inkPaint.accent, backgroundColor: inkPaint.trackOff },
  trackOn: { backgroundColor: inkPaint.indigo, alignItems: 'flex-end' },
  thumb: { width: 18, height: 18, borderRadius: 9, backgroundColor: inkPaint.light },
  toggleRow: { flexDirection: 'row', alignItems: 'center', minHeight: 56, gap: 12 },
  toggleLabel: { ...typography.body, color: '#352015', fontSize: 18, flex: 1 },
  volumeRow: { flexDirection: 'row', alignItems: 'center', minHeight: 56, gap: 10 },
  slider: { flex: 1, minHeight: 56 },
});
