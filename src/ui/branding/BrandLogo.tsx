import { StyleSheet, Text, View } from 'react-native';

import { nameCopy } from '@/content/locales/en/name';
import { inkPaint } from '@/ui/art/inkPilot';
import { typography } from '@/ui/typography';

import { MoonlitWordmark } from './MoonlitWordmark';

/** Shared wordmark with a live, scalable tagline where the layout calls for it. */
export function BrandLogo({ compact = false, maxWidth = 280, inkOnPaper = false }: {
  compact?: boolean;
  maxWidth?: number;
  inkOnPaper?: boolean;
}) {
  return (
    <View style={[styles.brand, { maxWidth }]}>
      <MoonlitWordmark light={!inkOnPaper} />
      <Text style={[styles.tagline, compact && styles.compactTagline, inkOnPaper && styles.inkOnPaper]}>
        {nameCopy.tagline}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  brand: { width: '100%', alignSelf: 'center', gap: 3 },
  tagline: { ...typography.body, color: inkPaint.light, textAlign: 'center', fontSize: 12, lineHeight: 19 },
  compactTagline: { fontSize: 10, lineHeight: 15 },
  inkOnPaper: { color: inkPaint.pencil },
});
