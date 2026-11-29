import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Overlay within the illustrated page; foreground content reserves its space. */
export function PageMusicDock({ children, testID, side = 'right' }: PropsWithChildren<{
  testID: string; side?: 'left' | 'right';
}>) {
  const insets = useSafeAreaInsets();
  return <View testID={testID} style={[styles.dock, {
    ...(side === 'left' ? { left: insets.left + 20 } : { right: insets.right + 20 }),
    bottom: insets.bottom + 8,
  }]}>{children}</View>;
}

const styles = StyleSheet.create({
  dock: { position: 'absolute' },
});
