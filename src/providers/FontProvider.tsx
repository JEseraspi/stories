import { loadAsync } from 'expo-font';
import { type PropsWithChildren, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PageLoadingScreen } from '@/ui/loading/PageLoadingScreen';
import { fontAssets } from '@/ui/typography';

/** Load once above routes so lettering is ready before the form is measured. */
export function FontProvider({ children }: PropsWithChildren) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    let active = true;
    void loadAsync(fontAssets).then(
      () => { if (active) setStatus('ready'); },
      () => { if (active) setStatus('error'); },
    );
    return () => { active = false; };
  }, [attempt]);

  if (status === 'ready') return children;
  if (status === 'loading') return <PageLoadingScreen message="Opening Moonlit Tales…" systemText />;

  // System text remains readable even when the bundled font loader fails.
  return (
    <ScrollView style={styles.root} contentContainerStyle={[styles.content, {
      paddingTop: insets.top + 32, paddingBottom: insets.bottom + 32,
      paddingLeft: insets.left + 32, paddingRight: insets.right + 32,
    }]}>
      <Text accessibilityRole={status === 'error' ? 'alert' : 'status'} style={styles.message}>
        {status === 'error' ? 'We couldn’t load the lettering.' : 'Opening Moonlit Tales…'}
      </Text>
      {status === 'error' && (
        <Pressable accessibilityRole="button" style={styles.retry} onPress={() => {
          setStatus('loading');
          setAttempt(current => current + 1);
        }}>
          <Text style={styles.retryLabel}>Try again</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#09172d' },
  content: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 18 },
  message: { color: '#fff6e4', fontSize: 22, lineHeight: 32, textAlign: 'center' },
  retry: { minWidth: 150, minHeight: 56, borderRadius: 28, backgroundColor: '#f3c867',
    paddingVertical: 14, paddingHorizontal: 28, justifyContent: 'center' },
  retryLabel: { textAlign: 'center', fontSize: 20, fontWeight: '600', color: '#39200b' },
});
