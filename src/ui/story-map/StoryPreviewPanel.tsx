import { type ComponentRef, type Ref, useRef, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { storyMapCopy, storyMapStories } from '@/content/locales/en/storyMap';
import { storyMapAssets, storyPreviewScenes } from '@/content/storyMapAssets';
import type { StoryMapEntry } from '@/game/storyCatalog';
import { InkControlIcon } from '@/ui/art/InkControlIcon';
import { PaperArtwork } from '@/ui/art/PaperArtwork';
import { inkPaint } from '@/ui/art/inkPilot';
import { typography } from '@/ui/typography';

import { CocoFernObjects } from './CocoFernObjects';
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

function Divider() {
  return <View accessible={false} style={styles.divider}>
    <View style={styles.dividerLine} /><Text style={styles.dividerStar}>✦</Text><View style={styles.dividerLine} />
  </View>;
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
  const imageWidth = Math.max(1, Math.min(artworkWidth - 2, (artworkHeight - 2) * 16 / 9));
  const imageHeight = imageWidth * 9 / 16;
  const scene = reading ? storyPreviewScenes[selected.assetId] : undefined;
  const pinAction = width >= 340 && fontScale <= 1.35;
  const actionLabel = reading ? 'Return to story preview' : playable ? playActionLabel ?? storyMapCopy.startStory : 'Read preview';
  const action = <MapPressable appearance={reading ? "paper" : "ink"} label={actionLabel} layoutRevision={layoutRevision} onPress={() => {
    if (playable && !reading) onStartStory?.(selected.storyId);
    else {
      scrollRef.current?.scrollTo({ y: 0, animated: false });
      if (onReadingChange) onReadingChange(!reading);
      else setLocalReading(value => !value);
    }
  }} style={[styles.action, pinAction ? styles.pinnedAction
    : { minHeight: Math.max(56, 70 * scale), marginTop: reading ? 22 * scale : 0 }]}>
    <InkControlIcon name={reading ? "back" : playable ? "play" : "book"} size={19}
      color={reading ? inkPaint.pencil : inkPaint.light} />
    <Text accessible={false} style={[styles.actionText, !reading && styles.lightText, pinAction ? styles.pinnedActionText
      : { fontSize: Math.max(19, 28 * textScale), lineHeight: Math.max(28, 38 * textScale), paddingVertical: 12 * scale }]}>
      {reading ? 'Back to preview' : actionLabel}
    </Text>
  </MapPressable>;

  return <View testID="story-map-preview" style={[styles.panel, { width, height }]} onAccessibilityEscape={onClose}>
    <PaperArtwork />
    <View testID="story-map-preview-viewport" style={[styles.viewport, {
      top: topInset, bottom: bottomInset, left: horizontalInset, right: horizontalInset,
    }]}>
      <View testID="story-map-preview-toolbar" style={[styles.toolbar, pinAction && styles.toolbarWithAction, { minHeight: toolbarHeight,
        marginBottom: 12 * scale }]}>
        <MapPressable appearance="paper" label="Close story preview" layoutRevision={layoutRevision} onPress={onClose}
          style={[styles.close, { paddingHorizontal: 18 * scale, paddingVertical: 4 * scale,
            minHeight: toolbarHeight }]}>
          <Svg style={styles.closeIcon} accessible={false} focusable={false} aria-hidden width={19} height={19} viewBox="0 0 20 20"
            fill="none" stroke={inkPaint.pencil} strokeWidth={2} strokeLinecap="round">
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
          width: imageWidth + 2, height: imageHeight + 2, marginHorizontal: (artworkWidth - imageWidth - 2) / 2 }]}>
          <View style={{ width: imageWidth, height: imageHeight }}>
            <Image source={scene ?? storyMapAssets[selected.assetId]} accessible={false} resizeMode="contain"
              style={{ width: imageWidth, height: imageHeight }} />
            {selected.storyId === 'coco-fern' && !reading && <CocoFernObjects width={imageWidth} />}
          </View>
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
  panel: { flexShrink: 0, borderWidth: 2, borderColor: 'transparent' },
  viewport: { position: 'absolute', overflow: 'hidden' },
  scroll: { flex: 1, minWidth: 0, minHeight: 0 },
  content: { flexGrow: 1 },
  toolbar: { flexDirection: 'row', justifyContent: 'flex-end', flexShrink: 0 },
  toolbarWithAction: { justifyContent: 'space-between', gap: 12 },
  pinnedAction: { minHeight: 56, minWidth: 0, flexShrink: 1, paddingHorizontal: 16 },
  pinnedActionText: { fontSize: 17, lineHeight: 23 },
  close: { minWidth: 100, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8 },
  closeIcon: { position: 'relative' },
  closeText: { ...typography.label, color: inkPaint.pencil },
  columns: { flex: 1, minHeight: 0, flexDirection: 'row', alignItems: 'stretch' },
  details: { flexGrow: 1, minWidth: 0, paddingBottom: 4 },
  eyebrow: { ...typography.label, color: inkPaint.pencil },
  title: { ...typography.heading, color: inkPaint.pencil, flexShrink: 1 },
  divider: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12,
    marginTop: 12, marginBottom: 6 },
  dividerLine: { flex: 1, height: 1, backgroundColor: inkPaint.border },
  dividerStar: { color: inkPaint.accent, fontSize: 19, lineHeight: 25 },
  artworkFrame: { alignSelf: 'center', borderRadius: 14, borderWidth: 1, borderColor: inkPaint.border, flexShrink: 0, overflow: 'hidden' },
  description: { ...typography.body, color: inkPaint.pencil },
  estimate: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 9 },
  estimateText: { ...typography.body, color: inkPaint.pencil, flexShrink: 1 },
  actionSpace: { flex: 1, minHeight: 18 },
  action: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingHorizontal: 15 },
  actionText: { ...typography.label, color: inkPaint.pencil, textAlign: 'center', flexShrink: 1 },
  lightText: { color: inkPaint.light },
  reading: { gap: 12, marginTop: 12 },
  detailLabel: { ...typography.label, color: inkPaint.accent, marginTop: 8 },
  detailText: { ...typography.body, color: inkPaint.pencil },
});
