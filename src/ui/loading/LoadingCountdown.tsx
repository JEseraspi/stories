import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { typography } from '@/ui/typography';

/** A coarse native readout for the authored transition, not asset-download data. */
export function LoadingCountdown({ duration, systemText = false }: {
  duration: number; systemText?: boolean;
}) {
  const [remaining, setRemaining] = useState(100);
  useEffect(() => {
    const started = Date.now();
    // Keep text updates isolated from the UI-thread fox and grass animation.
    const timer = setInterval(() => {
      setRemaining(Math.max(0, Math.ceil(100 * (1 - (Date.now() - started) / duration))));
    }, 80);
    const finish = setTimeout(() => setRemaining(0), duration);
    return () => { clearInterval(timer); clearTimeout(finish); };
  }, [duration]);
  const value = remaining;
  return <View accessible accessibilityRole="progressbar" accessibilityLabel="Page transition remaining"
    accessibilityValue={{ min: 0, max: 100, now: value, text: `${value}% remaining` }}>
    <Text accessible={false} style={[styles.percent, !systemText && typography.label]}>{value}%</Text>
  </View>;
}

const styles = StyleSheet.create({
  percent: { color: '#f8e19e', fontSize: 15, lineHeight: 23, fontVariant: ['tabular-nums'], textAlign: 'center' },
});
