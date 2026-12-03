import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { nameCopy } from '@/content/locales/en/name';
import { PageLoadingScreen } from '@/ui/loading/PageLoadingScreen';
import { typography } from '@/ui/typography';

/** Also works before CanvasKit or any scenic asset has loaded. */
export function ProfileGate({ failed, onRetry }: { failed: boolean; onRetry: () => void }) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const short = height - insets.top - insets.bottom < 400;
  if (!failed) return <PageLoadingScreen message={nameCopy.loading} />;
  return (
    <ScrollView style={styles.root} contentContainerStyle={[styles.content, short && styles.shortContent, {
      paddingTop: insets.top + (short ? 8 : 32), paddingBottom: insets.bottom + (short ? 8 : 32),
      paddingLeft: insets.left + 32, paddingRight: insets.right + 32,
    }]}>
      <Text accessible={false} style={[styles.moon, short && styles.shortMoon]}>☾</Text>
      <Text accessibilityRole={failed ? 'alert' : 'status'} style={styles.message}>
        {failed ? nameCopy.loadFailed : nameCopy.loading}
      </Text>
      {failed && <>
        <Text style={styles.help}>{nameCopy.loadHelp}</Text>
        <Pressable accessibilityRole="button" onPress={onRetry}
          style={({ pressed }) => [styles.retry, pressed && styles.pressed]}>
          <Text style={styles.retryLabel}>{nameCopy.retry}</Text>
        </Pressable>
      </>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#09172d' },
  content: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 18 },
  shortContent: { gap: 8 },
  shortMoon: { fontSize: 36 },
  moon: { color: '#f2d497', fontSize: 54 },
  message: { ...typography.body, color: '#fff6e4', fontSize: 22, lineHeight: 33, textAlign: 'center' },
  help: { ...typography.body, color: '#d7dce5', fontSize: 18, lineHeight: 27, textAlign: 'center', maxWidth: 400 },
  retry: { minWidth: 150, minHeight: 56, borderRadius: 28, backgroundColor: '#f3c867', paddingVertical: 14, paddingHorizontal: 28, justifyContent: 'center' },
  pressed: { backgroundColor: '#dfb04d' },
  retryLabel: { ...typography.label, textAlign: 'center', fontSize: 20, color: '#39200b' },
});
