import type { ComponentRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { storyMapCopy, storyMapStories } from '@/content/locales/en/storyMap';
import { storyMapAssets } from '@/content/storyMapAssets';
import type { StoryMapEntry } from '@/game/storyCatalog';
import type { getStoryLibraryGridLayout } from '@/layout/storyLibraryGrid';
import { StoryBookArtwork } from '@/scenes/StoryBookArtwork';
import { InkControlIcon } from '@/ui/art/InkControlIcon';
import { inkPaint } from '@/ui/art/inkPilot';
import { ButtonSurface, buttonMaterials } from '@/ui/buttons/ButtonSurface';
import { typography } from '@/ui/typography';

import { MapPressable } from './MapPressable';
import { StoryBookNameplateArtwork } from './StoryBookNameplateArtwork';

const paperboardScale = 0.8;

const bindings = [
  { leather: '#06483f', spine: '#032926', ribbon: '#f4bd4c', motif: 'moon' },
  { leather: '#472060', spine: '#200b3a', ribbon: '#ffbf45', motif: 'cloud' },
  { leather: '#7e343d', spine: '#381627', ribbon: '#f5c665', motif: 'leaf' },
  { leather: '#224c87', spine: '#10274a', ribbon: '#f4bd4c', motif: 'shell' },
  { leather: '#356536', spine: '#19371e', ribbon: '#f5c665', motif: 'leaf' },
  { leather: '#9b6028', spine: '#4e2c13', ribbon: '#ffbf45', motif: 'moon' },
] as const;

/** One stable native target wraps the dimensional book and its live caption. */
export function StoryGridCard({ story, index, layout, revision, clock, motionEnabled, disabled, selected, onSelect, onTarget }: {
  story: StoryMapEntry; index: number; layout: ReturnType<typeof getStoryLibraryGridLayout>;
  clock: SharedValue<number>; motionEnabled: boolean;
  revision: string; disabled: boolean; selected: boolean; onSelect: (storyId: string) => void;
  onTarget: (storyId: string, target: ComponentRef<typeof MapPressable> | null) => void;
}) {
  const copy = storyMapStories[story.textKey];
  if (!copy) return null;
  const scale = layout.labelScale;
  const compact = layout.compact;
  const baseWidth = Math.max(1, Math.min(layout.cardWidth - 8, compact ? layout.cardWidth : layout.bookWidth));
  // Compact the paper while retaining room for large text in narrow windows.
  const paperboardWidth = Math.min(baseWidth, Math.max(baseWidth * paperboardScale, 150 * layout.textScale));
  const binding = bindings[index % bindings.length]!;
  const playable = story.availability === 'playable';
  const actionText = playable ? 'Play story' : storyMapCopy.previewAction;
  const actionCue = layout.actionsAboveCovers ? (
    <View testID={`story-card-action-${story.storyId}`}
      style={[styles.topAction, playable ? styles.topPlay : styles.topPreview]}>
      <InkControlIcon name={playable ? 'play' : 'book'} size={17}
        color={playable ? inkPaint.light : inkPaint.pencil} />
      <Text accessible={false} style={[styles.topActionText, { color: playable ? inkPaint.light : inkPaint.pencil,
        fontSize: 14 * scale, lineHeight: 19 * scale }]}>{actionText}</Text>
    </View>
  ) : null;
  return <View testID={`book-${story.storyId}`} style={{ width: layout.cardWidth, minHeight: layout.cardHeight }}>
    <MapPressable ref={target => onTarget(story.storyId, target)}
      label={`${copy.title}. ${story.availability === 'playable' ? 'Ready to play' : storyMapCopy.previewLabel}`} selected={selected} keyboardFocusOnly
      layoutRevision={revision} disabled={disabled} onPress={() => onSelect(story.storyId)}
      style={[styles.target, compact && styles.compactTarget]}>
      {actionCue}
      <StoryBookArtwork storyId={story.storyId} source={storyMapAssets[story.assetId]} title={copy.shortTitle}
        width={layout.bookWidth} height={layout.artworkHeight} labelScale={scale} binding={binding}
        selected={selected} clock={clock} motionEnabled={motionEnabled} phase={index * 0.23} />
      <View style={[styles.details, { width: paperboardWidth,
        // Keep the button and its shadow above the parchment's lower trim, including at larger text sizes.
        paddingTop: (compact ? 5 : 8) * scale * paperboardScale, paddingBottom: (compact ? 10 : 24) * layout.textScale,
        gap: (compact ? 2 : 4) * scale * paperboardScale }]}>
        <StoryBookNameplateArtwork selected={selected} />
        <Text accessible={false} style={[styles.title, { fontSize: (compact ? 16 : 20) * scale, lineHeight: (compact ? 20 : 26) * scale }]}>
          {copy.shortTitle}</Text>
        <View style={styles.estimate}>
          <Svg width={compact ? 12 : 15} height={compact ? 12 : 15} viewBox="0 0 24 24" fill="none" stroke="#77402b"
            strokeWidth={1.8} accessible={false} focusable={false} aria-hidden>
            <Circle cx={12} cy={12} r={9} /><Path d="M12 6 V12 L16 14" />
          </Svg>
          <Text accessible={false} style={[styles.duration, { fontSize: (compact ? 13 : 14) * scale, lineHeight: (compact ? 17 : 20) * scale }]}>
            {storyMapCopy.estimatedLength(story.estimatedMinutes)}</Text>
        </View>
        {!layout.actionsAboveCovers && <ButtonSurface style={[styles.previewFace, compact && styles.compactPreviewFace]}>
          <Text accessible={false} style={[styles.preview, { fontSize: (compact ? 13 : 15) * scale, lineHeight: (compact ? 17 : 22) * scale }]}>
            {actionText}{' ›'}</Text>
        </ButtonSurface>}
      </View>
    </MapPressable>
  </View>;
}

const styles = StyleSheet.create({
  target: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 14, paddingVertical: 4 },
  compactTarget: { paddingVertical: 2 },
  topAction: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 4, paddingHorizontal: 4, paddingVertical: 3, marginHorizontal: 4, marginBottom: 4,
    borderWidth: 1, borderRadius: 12 },
  topPlay: { backgroundColor: inkPaint.indigo, borderColor: inkPaint.light },
  topPreview: { backgroundColor: inkPaint.paper, borderColor: inkPaint.border },
  topActionText: { ...typography.label, textAlign: 'center', flexShrink: 1 },
  // The SVG owns the paper outline and shading; a wrapper shadow exposes a rectangle around it.
  details: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14 * paperboardScale,
    marginTop: 2 },
  title: { ...typography.label, color: '#57261f', textAlign: 'center' },
  estimate: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', columnGap: 5 },
  duration: { ...typography.body, color: '#713826', textAlign: 'center', flexShrink: 1 },
  previewFace: { alignSelf: 'center', minWidth: '65%', maxWidth: '100%', paddingVertical: 2, paddingHorizontal: 12,
    borderRadius: 20 },
  compactPreviewFace: { paddingHorizontal: 6 },
  preview: { ...typography.label, color: buttonMaterials.gold.text, textAlign: 'center' },
});
