import { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { brandAssets, brandLogoAspectRatio, brandLogoBottomPaddingPerWidth } from '@/content/brandAssets';
import { nameCopy } from '@/content/locales/en/name';
import { typography } from '@/ui/typography';

/** Shared artwork with live, scalable supporting text on every branded page. */
export function BrandLogo({ compact = false, maxWidth = 280 }: { compact?: boolean; maxWidth?: number }) {
  const [imageFailed, setImageFailed] = useState(false);
  const [logoWidth, setLogoWidth] = useState(210);

  return (
    <View style={[styles.brand, { maxWidth }]} onLayout={event => {
      const width = event.nativeEvent.layout.width;
      if (width > 0) setLogoWidth(current => current === width ? current : width);
    }}>
      {imageFailed ? (
        <Text accessibilityRole="header" style={styles.fallbackTitle}>{nameCopy.title}</Text>
      ) : (
        <Image source={brandAssets.logo} accessible accessibilityRole="header"
          accessibilityLabel={nameCopy.title} resizeMode="contain" onError={() => setImageFailed(true)}
          style={[styles.logo, { height: logoWidth / brandLogoAspectRatio,
            marginBottom: -logoWidth * brandLogoBottomPaddingPerWidth }]} />
      )}
      <Text style={[styles.tagline, compact && styles.compactTagline]}>{nameCopy.tagline}</Text>
      <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
        style={styles.ornament}>
        <View style={styles.line} /><Text accessible={false} style={styles.star}>{'\u2726'}</Text><View style={styles.line} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  brand: { width: '100%', alignSelf: 'center', alignItems: 'center', gap: 3 },
  logo: { width: '100%' },
  fallbackTitle: { ...typography.brand, color: '#ffe0a0', fontSize: 48, textAlign: 'center',
    textShadowColor: '#170e29', textShadowOffset: { width: 0, height: 3 }, textShadowRadius: 8 },
  tagline: { ...typography.body, width: '100%', color: '#fff6df', fontSize: 12, lineHeight: 19,
    textAlign: 'center', textShadowColor: '#0b1230', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3 },
  compactTagline: { fontSize: 10, lineHeight: 15 },
  ornament: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  line: { width: 28, height: 1, backgroundColor: '#dcb96c' },
  star: { color: '#ffe397', fontSize: 9, lineHeight: 13 },
});
