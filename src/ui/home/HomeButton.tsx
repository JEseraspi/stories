import { type ComponentRef, type ReactNode, type Ref, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withTiming,
} from 'react-native-reanimated';

import { HomeButtonGlow } from '@/scenes/HomeButtonGlow';
import { InkControlIcon } from '@/ui/art/InkControlIcon';
import { inkPaint } from '@/ui/art/inkPilot';
import { ButtonSurface, buttonMaterials } from '@/ui/buttons/ButtonSurface';
import { typography } from '@/ui/typography';

import { buttonMotion } from './buttonMotion';

type Tone = 'gold' | 'violet' | 'teal';
type Props = {
  ref?: Ref<ComponentRef<typeof Pressable>>;
  label: string;
  accessibilityLabel?: string;
  icon: 'book' | 'play' | 'settings' | 'exit' | 'moon' | 'back' | 'next';
  tone?: Tone;
  motionEnabled: boolean;
  loopGlow?: boolean;
  disabled?: boolean;
  busy?: boolean;
  layoutRevision?: string;
  compact?: boolean;
  labelScale?: number;
  inkArt?: boolean;
  trailingIcon?: boolean;
  leadingArtwork?: ReactNode;
  onPress: () => void;
};

const glyphs = { book: '▤', play: '▶', settings: '⚙', exit: '↪', moon: '☾', back: '‹' };

/** A soft hover/focus glow leaves native button geometry still. */
export function HomeButton({
  label, accessibilityLabel, icon, tone = 'gold', motionEnabled, loopGlow = false, disabled = false, busy = false,
  layoutRevision, compact = false, labelScale = 1, inkArt = false, trailingIcon = false, leadingArtwork, onPress, ref,
}: Props) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [focused, setFocused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const unavailable = disabled || busy;
  const attention = useSharedValue(0);
  const dimensions = useRef({ x: 0, y: 0, ...size });
  const cancelledPress = useRef(false);
  const pressActive = useRef(false);
  const paint = inkArt ? { text: tone === 'gold' ? inkPaint.light : inkPaint.pencil }
    : buttonMaterials[tone];
  const highlighted = !unavailable && (loopGlow || focused || hovered);
  const glow = useAnimatedStyle(() => ({
    opacity: unavailable ? 0 : motionEnabled ? attention.value : highlighted ? 1 : 0,
  }));

  useEffect(() => {
    if (unavailable) {
      if (pressActive.current) cancelledPress.current = true;
      pressActive.current = false;
    }
  }, [unavailable]);

  useEffect(() => {
    cancelAnimation(attention);
    attention.set(motionEnabled && !unavailable ? withTiming(highlighted ? 1 : 0, {
      duration: highlighted ? buttonMotion.attentionIn : buttonMotion.attentionOut,
      easing: Easing.out(Easing.quad),
    }) : highlighted ? 1 : 0);
    return () => cancelAnimation(attention);
  }, [attention, highlighted, motionEnabled, unavailable]);

  useEffect(() => {
    if (pressActive.current) cancelledPress.current = true;
  }, [layoutRevision]);

  return (
    <Pressable ref={ref} accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: unavailable, busy }} disabled={unavailable}
      onPress={() => {
        if (!unavailable && !cancelledPress.current) {
          onPress();
        }
        cancelledPress.current = false;
      }}
      onPressIn={() => {
        if (unavailable) return;
        pressActive.current = true;
        cancelledPress.current = false;
      }}
      onPressOut={() => {
        pressActive.current = false;
      }}
      onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
      onHoverIn={event => {
        const pointer = event.nativeEvent as { pointerType?: string };
        if (!unavailable && pointer.pointerType !== 'touch') setHovered(true);
      }}
      onHoverOut={() => setHovered(false)}
      onLayout={event => {
        const { x, y, width, height } = event.nativeEvent.layout;
        if (dimensions.current.x !== x || dimensions.current.y !== y
          || dimensions.current.width !== width || dimensions.current.height !== height) {
          if (pressActive.current) cancelledPress.current = true;
          dimensions.current = { x, y, width, height };
        }
      }}
      style={({ pressed }) => [styles.target, compact && styles.compactTarget,
        focused && !unavailable && (inkArt ? styles.inkFocus : styles.focused),
        inkArt && pressed && !unavailable && styles.inkPressed, unavailable && styles.disabled]}>
      <ButtonSurface flat={inkArt ? (tone === 'gold' ? 'ink' : 'paper') : undefined} tone={tone} materialTestID="home-button-material"
        style={[styles.visual, compact && styles.compactVisual]}
        onLayout={event => {
          const { width, height } = event.nativeEvent.layout;
          setSize(current => current.width === width && current.height === height ? current : { width, height });
        }} underlay={<Animated.View testID="home-button-glow" accessible={false} accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[styles.halo, glow]}>
          <HomeButtonGlow width={size.width} height={size.height} active={highlighted} motionEnabled={motionEnabled} />
        </Animated.View>}>
        {icon === 'next' || trailingIcon ? (
          <View style={[styles.labelRow, styles.trailingRow, compact && styles.compactLabelRow, inkArt && compact && styles.inkCompactRow]}>
            <Text accessible={false} style={[styles.trailingLabel,
              { color: paint.text, fontSize: (trailingIcon ? (compact ? 27 : 32) : compact ? 20 : 24) * labelScale }]}>{label}</Text>
            {inkArt ? <InkControlIcon name={icon} color={paint.text} filled={trailingIcon} size={trailingIcon ? 27 : 21} /> : <Text accessible={false} style={[styles.chevron,
              { color: paint.text, fontSize: (compact ? 27 : 31) * labelScale,
                lineHeight: (compact ? 27 : 31) * labelScale }]}>{'\u203a'}</Text>}
          </View>
        ) : (
          <View style={[styles.labelRow, compact && styles.compactLabelRow, inkArt && styles.inkLeadingRow, inkArt && compact && styles.inkCompactRow]}>
            <View style={leadingArtwork ? styles.menuArtwork : inkArt && (compact ? styles.inkCompactGlyph : styles.inkGlyph)}>
              {leadingArtwork || (inkArt ? <InkControlIcon name={icon} color={paint.text} /> : <Text accessible={false} style={[styles.icon,
                { color: paint.text, fontSize: (compact ? 23 : 26) * labelScale }]}>{glyphs[icon]}</Text>)}
            </View>
            <Text accessible={false} style={[styles.label, inkArt && styles.inkLabel,
              { color: paint.text, fontSize: (compact ? 20 : 25) * labelScale }]}>{label}</Text>
            {!inkArt && <View style={styles.balance} />}
          </View>
        )}
      </ButtonSurface>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  target: { minHeight: 68, minWidth: 56, borderRadius: 36, borderWidth: 2, borderColor: 'transparent' },
  compactTarget: { minHeight: 56 },
  inkPressed: { opacity: 0.86 },
  inkFocus: { borderColor: inkPaint.focus, outlineColor: inkPaint.focus, outlineWidth: 2, outlineOffset: 2 },
  focused: { borderColor: '#fff9de' },
  disabled: { opacity: 0.5 },
  visual: { flex: 1, minHeight: 64 },
  compactVisual: { minHeight: 52 },
  halo: { ...StyleSheet.absoluteFill, borderRadius: 34 },
  labelRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 13, gap: 12 },
  compactLabelRow: { paddingVertical: 9 },
  inkCompactRow: { paddingHorizontal: 10, paddingVertical: 6, gap: 7 },
  menuArtwork: { alignItems: 'center', flexShrink: 0 },
  inkGlyph: { width: 30, alignItems: 'center' },
  inkCompactGlyph: { width: 24, alignItems: 'center' },
  inkLeadingRow: { justifyContent: 'center' },
  inkLabel: { flexGrow: 0, flexShrink: 1, flexBasis: 'auto' },
  icon: { width: 30, fontSize: 26, textAlign: 'center' },
  label: { ...typography.label, flex: 1, textAlign: 'center', fontSize: 25 },
  trailingRow: { justifyContent: 'center', paddingHorizontal: 16, gap: 8 },
  // Explicit auto basis preserves the label's natural width in React Native Web.
  // The leading-icon variant's flex:1 would otherwise leave this text no width.
  trailingLabel: { ...typography.label, textAlign: 'center', fontSize: 24,
    flexBasis: 'auto', flexGrow: 0, flexShrink: 1 },
  chevron: { fontSize: 31, lineHeight: 31, flexShrink: 0 },
  balance: { width: 30 },
});
