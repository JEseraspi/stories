import { type ComponentRef, type Ref, useId, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Defs, G, Image as SvgImage, LinearGradient, Mask, Path, Rect, Stop } from 'react-native-svg';

import { storyMapCopy, storyMapStories } from '@/content/locales/en/storyMap';
import { storyMapAssets } from '@/content/storyMapAssets';
import type { StoryMapEntry } from '@/game/storyCatalog';
import { buttonMaterials } from '@/ui/buttons/ButtonSurface';
import { typography } from '@/ui/typography';

import { MapPressable } from './MapPressable';

export type StoryPreviewPanelProps = {
  selected: StoryMapEntry;
  onClose: () => void;
  layoutRevision: string;
  width: number;
  height: number;
  largerText?: boolean;
  headingRef?: Ref<ComponentRef<typeof Text>>;
  reading?: boolean;
  onReadingChange?: (reading: boolean) => void;
  onStartStory?: (storyId: string) => void;
  playableStatus?: string;
  playActionLabel?: string;
};

const pageShape = 'M10 70 Q10 12 76 14 C238 20 414 0 564 16 Q590 18 600 30 Q610 18 636 16 C786 0 962 20 1124 14 Q1190 12 1190 70 L1190 552 Q1190 604 1130 604 C974 604 790 620 632 602 Q610 600 600 590 Q590 600 568 602 C410 620 226 604 70 604 Q10 604 10 552 Z';

function LeafSprig({ x, y, flip = false }: { x: number; y: number; flip?: boolean }) {
  return <G transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`} fill="#d9ab61">
    <Path d="M0 76 Q0 34 32 4" fill="none" stroke="#d9ab61" strokeWidth="1.3" />
    <Path d="M4 60 Q-15 57 -10 43 Q3 42 4 60 M8 47 Q-8 39 -2 27 Q11 29 8 47 M15 33 Q3 19 14 10 Q23 18 15 33 M25 17 Q20 1 34 0 Q39 12 25 17 M5 58 Q13 40 27 44 Q26 57 5 58 M11 42 Q23 24 36 31 Q32 43 11 42 M22 25 Q36 11 46 19 Q38 31 22 25" />
  </G>;
}

/** Decorative paper only; every label, reading passage and action remains native. */
function Parchment({ width, height, gradientId }: { width: number; height: number; gradientId: string }) {
  return <Svg accessible={false} focusable={false} aria-hidden pointerEvents="none"
    width={width} height={height} viewBox="0 0 1200 620" preserveAspectRatio="none" style={StyleSheet.absoluteFill}>
    <Defs>
      <LinearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
        <Stop offset="0%" stopColor="#fff9e9" /><Stop offset="58%" stopColor="#fff2d8" />
        <Stop offset="100%" stopColor="#f8e2b9" />
      </LinearGradient>
    </Defs>
    <Path d={pageShape} fill="#f0cd8c" stroke="#9e601f" strokeWidth="2" />
    <Path d={pageShape} fill={`url(#${gradientId})`} stroke="#fff6db" strokeWidth="5"
      transform="translate(7 6) scale(.988 .98)" />
    <Path d={pageShape} fill="none" stroke="#dda85a" strokeWidth="1.1"
      transform="translate(15 14) scale(.975 .954)" />
    <LeafSprig x={42} y={48} /><G transform="translate(0 576) scale(1 -1)"><LeafSprig x={42} y={0} />
      <LeafSprig x={1158} y={0} flip /></G>
  </Svg>;
}

function Divider() {
  return <View accessible={false} style={styles.divider}>
    <View style={styles.dividerLine} /><Text style={styles.dividerStar}>✦</Text><View style={styles.dividerLine} />
  </View>;
}

/** Feather the illustration itself so the actual page shows through every edge. */
function PreviewIllustration({ assetId, width, height, id }: {
  assetId: StoryMapEntry['assetId']; width: number; height: number; id: string;
}) {
  return <Svg accessible={false} focusable={false} aria-hidden pointerEvents="none"
    width={width} height={height}>
    <Defs>
      {(['horizontal', 'vertical'] as const).map(axis => <G key={axis}>
        <LinearGradient id={`${id}-${axis}-fade`} x1="0%" y1="0%"
          x2={axis === 'horizontal' ? '100%' : '0%'} y2={axis === 'vertical' ? '100%' : '0%'}>
          <Stop offset="0%" stopColor="#000" />
          <Stop offset="2%" stopColor="#141414" />
          <Stop offset="5%" stopColor="#666" />
          <Stop offset="9%" stopColor="#e0e0e0" />
          <Stop offset="13%" stopColor="#fff" />
          <Stop offset="87%" stopColor="#fff" />
          <Stop offset="91%" stopColor="#e0e0e0" />
          <Stop offset="95%" stopColor="#666" />
          <Stop offset="98%" stopColor="#141414" />
          <Stop offset="100%" stopColor="#000" />
        </LinearGradient>
        <Mask id={`${id}-${axis}-mask`} x={0} y={0} width={width} height={height}
          maskUnits="userSpaceOnUse" maskType="luminance">
          <Rect width={width} height={height} fill={`url(#${id}-${axis}-fade)`} />
        </Mask>
      </G>)}
    </Defs>
    <G mask={`url(#${id}-horizontal-mask)`}>
      <SvgImage href={storyMapAssets[assetId]} width={width} height={height}
        preserveAspectRatio="xMidYMid slice" mask={`url(#${id}-vertical-mask)`} />
    </G>
  </Svg>;
}

/** The caller supplies playable status; this panel owns only preview presentation. */
export function StoryPreviewPanel(props: StoryPreviewPanelProps) {
  return <StoryPreviewContent key={props.selected.storyId} {...props} />;
}

function StoryPreviewContent({ selected, onClose, layoutRevision, width, height, largerText = false,
  headingRef, onStartStory, reading: controlledReading, onReadingChange, playableStatus, playActionLabel }: StoryPreviewPanelProps) {
  const { fontScale } = useWindowDimensions();
  const [localReading, setLocalReading] = useState(false);
  const [bodyViewportHeight, setBodyViewportHeight] = useState<number | null>(null);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const artworkId = `story-preview-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const reading = controlledReading ?? localReading;
  const copy = storyMapStories[selected.textKey];
  if (!copy) return null;
  const scale = Math.max(0.72, Math.min(1.15, width / 1100));
  const textScale = scale * (largerText ? 1.16 : 1);
  const playable = selected.availability === 'playable' && Boolean(onStartStory);
  const horizontalInset = Math.max(18, Math.min(48, width * 0.038));
  const topInset = Math.max(height < 320 ? 8 : 16, height * 0.04);
  const bottomInset = topInset;
  const columnGap = Math.max(16, Math.min(42, width * 0.035));
  const toolbarHeight = Math.max(56, 50 * scale);
  const bodyHeight = Math.max(1, height - topInset - bottomInset - toolbarHeight - 12 * scale);
  const artworkWidth = Math.max(1, (width - horizontalInset * 2 - columnGap) * (width < 620 ? 0.35 : 0.52));
  const artworkHeight = Math.max(1, bodyViewportHeight ?? bodyHeight);
  const pinAction = !reading && !largerText && height < 420 && width >= 340 && fontScale <= 1.35;
  const actionLabel = reading ? 'Return to story preview' : playable ? playActionLabel ?? storyMapCopy.startStory : 'Read preview';
  const action = <MapPressable gold label={actionLabel} layoutRevision={layoutRevision} onPress={() => {
    if (playable && !reading) onStartStory?.(selected.storyId);
    else {
      scrollRef.current?.scrollTo({ y: 0, animated: false });
      if (onReadingChange) onReadingChange(!reading);
      else setLocalReading(value => !value);
    }
  }} style={[styles.action, pinAction ? styles.pinnedAction
    : { minHeight: Math.max(56, 70 * scale), marginTop: reading ? 22 * scale : 0 }]}>
    <Text accessible={false} style={[styles.actionText, pinAction ? styles.pinnedActionText
      : { fontSize: Math.max(19, 28 * textScale), lineHeight: Math.max(28, 38 * textScale), paddingVertical: 12 * scale }]}>
      {reading ? 'Back to preview' : actionLabel}
    </Text>
  </MapPressable>;

  return <View testID="story-map-preview" style={[styles.panel, { width, height }]} onAccessibilityEscape={onClose}>
    <Parchment width={width} height={height} gradientId={`${artworkId}-paper`} />
    <View testID="story-map-preview-viewport" style={[styles.viewport, {
      top: topInset, bottom: bottomInset, left: horizontalInset, right: horizontalInset,
    }]}>
      <View testID="story-map-preview-toolbar" style={[styles.toolbar, pinAction && styles.toolbarWithAction, { minHeight: toolbarHeight,
        marginBottom: 12 * scale }]}>
        <MapPressable gold label="Close story preview" layoutRevision={layoutRevision} onPress={onClose}
          style={[styles.close, { paddingHorizontal: 18 * scale, paddingVertical: 4 * scale,
            minHeight: toolbarHeight }]}>
          <Svg accessible={false} focusable={false} aria-hidden width={19} height={19} viewBox="0 0 20 20"
            fill="none" stroke={buttonMaterials.gold.text} strokeWidth={2} strokeLinecap="round">
            <Path d="M5 5 L15 15 M15 5 L5 15" />
          </Svg>
          <Text accessible={false} style={[styles.closeText, { fontSize: Math.max(15, 19 * textScale) }]}>Close</Text>
        </MapPressable>
        {pinAction && action}
      </View>
      <View testID="story-map-preview-columns" style={[styles.columns, { gap: columnGap }]}
        onLayout={event => {
          const next = event.nativeEvent.layout.height;
          setBodyViewportHeight(current => current === next ? current : next);
        }}>
        <View testID="story-map-preview-artwork" style={[styles.artworkFrame, {
          width: artworkWidth, height: artworkHeight }]}>
          <PreviewIllustration assetId={selected.assetId} width={artworkWidth} height={artworkHeight}
            id={`${artworkId}-illustration`} />
        </View>
        <ScrollView ref={scrollRef} key={selected.storyId} testID="story-map-preview-scroll" style={styles.scroll}
          bounces={false} showsVerticalScrollIndicator
          contentContainerStyle={[styles.content, { minHeight: artworkHeight }]}>
          <View testID="story-map-preview-details" style={styles.details}>
            <Text style={[styles.eyebrow, { fontSize: Math.max(15, 20 * textScale),
              lineHeight: Math.max(23, 29 * textScale) }]}>{playable ? playableStatus ?? 'Ready to play' : storyMapCopy.previewLabel}</Text>
            <Text ref={headingRef} accessible accessibilityRole="header" accessibilityLabel={copy.title}
              style={[styles.title, { fontSize: Math.max(25, 45 * textScale),
                lineHeight: Math.max(34, 57 * textScale), marginTop: 4 * scale }]}>{copy.shortTitle}</Text>
            <Divider />
            {reading ? <View testID="story-map-reading-preview" style={styles.reading}>
              <Text style={[styles.description, { fontSize: Math.max(17, 21 * textScale),
                lineHeight: Math.max(26, 31 * textScale) }]}>{copy.description}</Text>
              <Text style={[styles.description, { fontSize: Math.max(17, 22 * textScale),
                lineHeight: Math.max(27, 33 * textScale) }]}>{copy.excerpt}</Text>
              <Text style={[styles.detailLabel, { fontSize: Math.max(14, 16 * textScale) }]}>{storyMapCopy.setting}</Text>
              <Text style={[styles.detailText, { fontSize: Math.max(17, 20 * textScale),
                lineHeight: Math.max(26, 30 * textScale) }]}>{copy.setting}</Text>
              <Text style={[styles.detailLabel, { fontSize: Math.max(14, 16 * textScale) }]}>{storyMapCopy.characters}</Text>
              <Text style={[styles.detailText, { fontSize: Math.max(17, 20 * textScale),
                lineHeight: Math.max(26, 30 * textScale) }]}>{copy.characters.join(', ')}</Text>
            </View> : <>
              <Text style={[styles.description, { fontSize: Math.max(17, 23 * textScale),
                lineHeight: Math.max(26, 34 * textScale), marginTop: 12 * scale }]}>{copy.setting}</Text>
              <View style={[styles.estimate, { marginTop: 18 * scale, marginBottom: 12 * scale }]}>
                <Svg accessible={false} focusable={false} aria-hidden width={25 * scale} height={25 * scale}
                  viewBox="0 0 24 24" fill="none" stroke="#7c3025" strokeWidth={1.8} strokeLinecap="round">
                  <Circle cx={12} cy={12} r={9} /><Path d="M12 6 V12 H17" />
                </Svg>
                <Text style={[styles.estimateText, { fontSize: Math.max(16, 21 * textScale),
                  lineHeight: Math.max(25, 31 * textScale) }]}>
                  {storyMapCopy.estimatedLength(selected.estimatedMinutes)}
                </Text>
              </View>
            </>}
            {!pinAction && <>
              <View style={styles.actionSpace} />
              {action}
            </>}
          </View>
        </ScrollView>
      </View>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  panel: { flexShrink: 0, shadowColor: '#170e17', shadowOpacity: 0.65, shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 } },
  viewport: { position: 'absolute', overflow: 'hidden' },
  scroll: { flex: 1, minWidth: 0, minHeight: 0 },
  content: { flexGrow: 1 },
  toolbar: { flexDirection: 'row', justifyContent: 'flex-end', flexShrink: 0 },
  toolbarWithAction: { justifyContent: 'space-between', gap: 12 },
  pinnedAction: { minHeight: 56, minWidth: 0, flexShrink: 1, paddingHorizontal: 16 },
  pinnedActionText: { fontSize: 17, lineHeight: 23 },
  close: { minWidth: 100, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8 },
  closeText: { ...typography.label, color: buttonMaterials.gold.text },
  columns: { flex: 1, minHeight: 0, flexDirection: 'row', alignItems: 'stretch' },
  details: { flexGrow: 1, minWidth: 0, paddingBottom: 4 },
  eyebrow: { ...typography.label, color: '#782a23' },
  title: { ...typography.heading, color: '#6e211e', flexShrink: 1 },
  divider: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12,
    marginTop: 12, marginBottom: 6 },
  dividerLine: { flex: 1, height: 1, backgroundColor: '#cc9c58' },
  dividerStar: { color: '#bd8b44', fontSize: 19, lineHeight: 25 },
  artworkFrame: { flexShrink: 0, overflow: 'hidden' },
  description: { ...typography.body, color: '#772b24' },
  estimate: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 9 },
  estimateText: { ...typography.body, color: '#7c3025', flexShrink: 1 },
  actionSpace: { flex: 1, minHeight: 18 },
  action: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 15 },
  actionText: { ...typography.label, color: buttonMaterials.gold.text, textAlign: 'center' },
  reading: { gap: 12, marginTop: 12 },
  detailLabel: { ...typography.label, color: '#9c5e30', marginTop: 8 },
  detailText: { ...typography.body, color: '#6e3227' },
});
