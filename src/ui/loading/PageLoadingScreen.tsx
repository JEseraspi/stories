import { useContext, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { brandAssets, brandLogoAspectRatio, brandLogoBottomPaddingPerWidth } from '@/content/brandAssets';
import { loadingAssets } from '@/content/loadingAssets';
import { LoadingFoxEyes } from '@/scenes/LoadingFoxEyes';
import { useLoadingProgress } from '@/scenes/useLoadingProgress';
import { useSceneActivity } from '@/scenes/useSceneActivity';
import { typography } from '@/ui/typography';

import { LoadingMotionContext } from './loadingMotion';
import { LoadingProgress } from './LoadingProgress';

type Props = {
  message?: string;
  gentleMotion?: boolean;
  active?: boolean;
  systemText?: boolean;
  duration?: number;
};

/** Bundled scenery and native UI work before CanvasKit or fonts initialize. */
export function PageLoadingScreen({ message = 'Getting your story ready', gentleMotion = true,
  active = true, systemText = false, duration }: Props) {
  const preference = useContext(LoadingMotionContext);
  const { motionEnabled } = useSceneActivity(active, preference && gentleMotion);
  const progress = useLoadingProgress(motionEnabled, duration);
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [logoFailed, setLogoFailed] = useState(false);
  const [sceneryFailed, setSceneryFailed] = useState(false);
  const [sceneryReady, setSceneryReady] = useState(false);
  const padding = Math.max(16, Math.min(48, width * 0.035));
  const availableWidth = Math.max(0, width - insets.left - insets.right - padding * 2);
  const usableHeight = Math.max(0, height - insets.top - insets.bottom);
  const short = usableHeight < 520;
  const panelWidth = Math.min(440, availableWidth, Math.max(220, availableWidth * 0.42));
  const logoWidth = Math.min(panelWidth * (short ? 1.16 : 1.2), panelWidth + padding * 2, usableHeight * (short ? 0.6 : 0.7));
  const headingSize = Math.max(17, Math.min(short ? 22 : 25, panelWidth * 0.074));

  return (
    <View testID="page-loading-screen" style={styles.root}>
      {!sceneryFailed && <Image testID="loading-scenery" source={loadingAssets.storybook}
        accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
        pointerEvents="none" resizeMode="cover" onLoad={() => setSceneryReady(true)}
        onError={() => setSceneryFailed(true)} style={styles.scenery} />}
      {sceneryReady && !sceneryFailed
        && <LoadingFoxEyes width={width} height={height} motionEnabled={motionEnabled} />}
      <ScrollView style={styles.scroll} contentContainerStyle={[styles.content, {
        paddingTop: insets.top + (short ? 8 : 32), paddingBottom: insets.bottom + (short ? 8 : 32),
        paddingLeft: insets.left + padding, paddingRight: insets.right + padding,
      }]}>
        <View testID="loading-copy" style={[styles.panel, { width: panelWidth, gap: short ? 8 : 18 }]}>
          {logoFailed ? <Text accessibilityRole="header"
            style={[styles.title, !systemText && typography.brand]}>Moonlit Tales</Text>
            : <Image source={brandAssets.logo} accessible accessibilityRole="header"
              accessibilityLabel="Moonlit Tales" resizeMode="contain" onError={() => setLogoFailed(true)}
              style={{ width: logoWidth, height: logoWidth / brandLogoAspectRatio,
                marginBottom: -logoWidth * brandLogoBottomPaddingPerWidth }} />}
          <View pointerEvents="none" accessible={false} accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants" style={styles.ornament}>
            <View style={styles.rule} />
            <Svg width={18} height={18} viewBox="0 0 18 18">
              <Path d="M9 0 L11 6 L17 9 L11 11 L9 18 L7 11 L1 9 L7 7 Z" fill="#fce09b" />
            </Svg>
            <View style={styles.rule} />
          </View>
          <View style={[styles.copy, { gap: short ? 6 : 9 }]}>
            <Text style={[styles.headline, { fontSize: headingSize, lineHeight: headingSize * 1.4 },
              !systemText && typography.heading]}>A little magic is on its way</Text>
            <Text accessibilityRole="status" accessibilityLiveRegion="polite"
              style={[styles.message, { fontSize: short ? 14 : 16 }, !systemText && typography.body]}>{message}</Text>
          </View>
          <LoadingProgress key={duration ?? 'indeterminate'} width={Math.max(0, panelWidth - 8)}
            progress={progress} duration={duration} motionEnabled={motionEnabled} />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#091426' },
  scenery: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  scroll: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', alignItems: 'flex-end' },
  panel: { alignItems: 'center', paddingBottom: 12 },
  title: { color: '#ffe1a0', fontSize: 40, lineHeight: 52, textAlign: 'center' },
  copy: { alignItems: 'center', width: '100%' },
  headline: { color: '#ffe4a2', textAlign: 'center', textShadowColor: '#000b', textShadowRadius: 6 },
  message: { color: '#f2e7d1', fontSize: 16, lineHeight: 25, textAlign: 'center',
    textShadowColor: '#000d', textShadowRadius: 5 },
  ornament: { flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: -5 },
  rule: { height: 1, width: 35, backgroundColor: '#e9bc6b99' },
});
