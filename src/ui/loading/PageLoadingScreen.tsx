import { useContext, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLoadingProgress } from '@/scenes/useLoadingProgress';
import { useSceneActivity } from '@/scenes/useSceneActivity';
import { inkPaint } from '@/ui/art/inkPilot';
import { InkSprig } from '@/ui/art/InkSprig';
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
  const [sceneryFailed, setSceneryFailed] = useState(false);
  const padding = Math.max(16, Math.min(48, width * 0.035));
  const availableWidth = Math.max(0, width - insets.left - insets.right - padding * 2);
  const usableHeight = Math.max(0, height - insets.top - insets.bottom);
  const short = usableHeight < 520;
  const panelWidth = Math.min(440, availableWidth, Math.max(220, availableWidth * 0.42));
  const headingSize = Math.max(17, Math.min(short ? 22 : 25, panelWidth * 0.074));

  return (
    <View testID="page-loading-screen" style={styles.root}>
      {!sceneryFailed && <Image testID="loading-scenery" source={require('@/assets/art/ink/home.jpg')}
        accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
        pointerEvents="none" resizeMode="cover"
        onError={() => setSceneryFailed(true)} style={styles.scenery} />}
      <ScrollView style={styles.scroll} contentContainerStyle={[styles.content, {
        paddingTop: insets.top + (short ? 8 : 32), paddingBottom: insets.bottom + (short ? 8 : 32),
        paddingLeft: insets.left + padding, paddingRight: insets.right + padding,
      }]}>
        <View testID="loading-copy" style={[styles.panel, { width: panelWidth, gap: short ? 8 : 18 }]}>
          <Text accessibilityRole="header" style={[styles.title, !systemText && typography.heading,
            { fontSize: short ? 27 : 38 }]}>Moonlit Tales</Text>
          <InkSprig />
          <View style={[styles.copy, { gap: short ? 6 : 9 }]}>
            <Text style={[styles.headline, { fontSize: headingSize, lineHeight: headingSize * 1.4 },
              !systemText && typography.heading]}>A little magic is on its way</Text>
            <Text accessibilityRole="status" accessibilityLiveRegion="polite"
              style={[styles.message, { fontSize: short ? 14 : 16 }, !systemText && typography.body]}>{message}</Text>
          </View>
          <LoadingProgress key={duration ?? 'indeterminate'} width={Math.max(0, panelWidth - 32)}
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
  panel: { alignItems: 'center', padding: 14, borderRadius: 22, borderWidth: 1.5,
    borderColor: inkPaint.border, backgroundColor: inkPaint.paper },
  title: { color: inkPaint.pencil, textAlign: 'center' },
  copy: { alignItems: 'center', width: '100%' },
  headline: { color: inkPaint.pencil, textAlign: 'center' },
  message: { color: inkPaint.quiet, textAlign: 'center' },
});
