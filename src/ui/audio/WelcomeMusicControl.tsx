import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { InkControlIcon } from '@/ui/art/InkControlIcon';
import { inkPaint } from '@/ui/art/inkPilot';
import { musicCopy } from '@/content/locales/en/music';

type Props = {
  status: 'loading' | 'playing' | 'paused' | 'muted' | 'error';
  onPress: () => void;
  inkArt?: boolean;
};

/** Native controls dispatch intent to the shared owner; no screen owns a player. */
export function WelcomeMusicControl({ status, onPress, inkArt = false }: Props) {
  const [focused, setFocused] = useState(false);
  const playing = status === 'playing';
  const loading = status === 'loading';
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={musicCopy[status]}
      accessibilityHint={playing ? musicCopy.muteHint
        : loading ? musicCopy.cancelHint : status === 'error' ? musicCopy.errorHint : musicCopy.playHint}
      accessibilityState={{ busy: loading, selected: playing }}
      onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} onPress={onPress}
      style={({ pressed }) => [styles.button, focused && (inkArt ? styles.inkFocus : styles.focused),
        pressed && (inkArt ? styles.inkPressed : styles.pressed)]}>
      <View accessible={false} importantForAccessibility="no-hide-descendants"
        style={[styles.disc, playing && styles.playingDisc, inkArt && styles.inkDisc]}>
        {inkArt ? <InkControlIcon name={loading ? 'stop' : playing ? 'sound' : 'mute'} color={inkPaint.light} />
          : loading ? <View style={styles.stop} /> : (
          <View style={styles.icon}>
            <View style={styles.speakerBack} />
            <View style={styles.speakerCone} />
            {playing ? <><View style={styles.innerWave} /><View style={styles.outerWave} /></>
              : <View style={styles.muteSlash} />}
          </View>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { width: 48, height: 48, borderRadius: 24, borderWidth: 2,
    borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  disc: { width: 38, height: 38, borderRadius: 19, borderWidth: 1,
    borderColor: '#a88b58', backgroundColor: '#13233d', alignItems: 'center', justifyContent: 'center' },
  playingDisc: { backgroundColor: '#20374b', borderColor: '#ddc28b' },
  icon: { width: 28, height: 28 },
  speakerBack: { position: 'absolute', width: 5, height: 10, top: 9, left: 3,
    backgroundColor: '#f2d28e', borderRadius: 1 },
  speakerCone: { position: 'absolute', width: 0, height: 0, left: 6, top: 5,
    borderTopWidth: 9, borderBottomWidth: 9, borderRightWidth: 10,
    borderTopColor: 'transparent', borderBottomColor: 'transparent', borderRightColor: '#f2d28e' },
  innerWave: { position: 'absolute', width: 4, height: 10, left: 19, top: 9,
    borderRightWidth: 2, borderColor: '#f2d28e', borderTopRightRadius: 6, borderBottomRightRadius: 6 },
  outerWave: { position: 'absolute', width: 7, height: 18, left: 20, top: 5,
    borderRightWidth: 2, borderColor: '#f2d28e', borderTopRightRadius: 11, borderBottomRightRadius: 11 },
  muteSlash: { position: 'absolute', width: 30, height: 2, left: -1, top: 13,
    backgroundColor: '#ffe3a5', transform: [{ rotate: '-45deg' }] },
  stop: { width: 11, height: 11, backgroundColor: '#f2d28e', borderRadius: 1 },
  inkDisc: { borderColor: inkPaint.border, backgroundColor: inkPaint.indigo },
  inkFocus: { borderColor: inkPaint.light, outlineColor: inkPaint.focus, outlineWidth: 2 },
  inkPressed: { backgroundColor: inkPaint.accent },
  focused: { borderWidth: 2, borderColor: '#fff0b6' },
  pressed: { backgroundColor: '#294260' },
});
