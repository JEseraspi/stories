import type { ComponentRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';

import { storyMapCopy, storyMapStories } from '@/content/locales/en/storyMap';
import { storyMapAssets } from '@/content/storyMapAssets';
import type { StoryMapEntry } from '@/game/storyCatalog';
import { getStoryBookGeometry } from '@/layout/storyBookPresentation';
import type { getStoryMapLayout } from '@/layout/storyMapLayout';
import { StoryBookArtwork } from '@/scenes/StoryBookArtwork';
import { typography } from '@/ui/typography';

import { MapPressable } from './MapPressable';
import { StoryBookNameplateArtwork } from './StoryBookNameplateArtwork';

type Layout = ReturnType<typeof getStoryMapLayout>;

export type StoryShelfBookProps = {
  story: StoryMapEntry;
  index: number;
  layout: Layout;
  revision: string;
  disabled: boolean;
  selected: boolean;
  clock: SharedValue<number>;
  motionEnabled: boolean;
  onSelect: (storyId: string) => void;
  onTarget: (storyId: string, target: ComponentRef<typeof MapPressable> | null) => void;
};

const bindings = [
  { leather: '#06463e', spine: '#032926', ribbon: '#f4bd4c', magic: '#ffd16a', motif: 'moon' },
  { leather: '#401c61', spine: '#200b3a', ribbon: '#ffbf45', magic: '#ffc759', motif: 'cloud' },
  { leather: '#005768', spine: '#023443', ribbon: '#f4bd4c', magic: '#ffdc7f', motif: 'shell' },
  { leather: '#642f3f', spine: '#381627', ribbon: '#f5c665', magic: '#ffd16a', motif: 'leaf' },
] as const;

/** A fixed native control in the horizontal shelf; only its artwork can hover. */
export function StoryShelfBook({ story, index, layout, revision, disabled, selected, clock,
  motionEnabled, onSelect, onTarget }: StoryShelfBookProps) {
  const copy = storyMapStories[story.textKey];
  if (!copy) return null;
  const binding = bindings[index % bindings.length]!;
  const { volumeWidth } = getStoryBookGeometry(layout.bookWidth, layout.bookHeight);
  const plaqueWidth = layout.textScale >= 1.5 ? layout.tileWidth : Math.min(layout.tileWidth,
    Math.max(144 * Math.min(layout.textScale, 1.4), volumeWidth * 0.91));
  return <View testID={`book-${story.storyId}`} style={{ width: layout.tileWidth, alignItems: 'center' }}>
    <MapPressable ref={target => onTarget(story.storyId, target)}
      label={`${copy.title}. ${storyMapCopy.previewLabel}`} selected={selected} keyboardFocusOnly
      layoutRevision={revision} disabled={disabled} onPress={() => onSelect(story.storyId)}
      style={[styles.bookTarget, { width: layout.tileWidth }]}>
      <StoryBookArtwork storyId={story.storyId} source={storyMapAssets[story.assetId]} title={copy.shortTitle}
        width={layout.bookWidth} height={layout.bookHeight} labelScale={layout.labelScale} binding={binding}
        selected={selected} clock={clock} motionEnabled={motionEnabled} phase={index * 0.9} />
      <View testID={`book-nameplate-${story.storyId}`} style={[styles.titlePlaque,
        { width: plaqueWidth, paddingVertical: 7 * layout.labelScale }]}>
        <StoryBookNameplateArtwork selected={selected} />
        <Text accessible={false} style={[styles.storyTitle, { fontSize: 18 * layout.labelScale,
          lineHeight: 23 * layout.labelScale }]}>{copy.shortTitle}</Text>
        <Text accessible={false} style={[styles.storyStatus, { fontSize: 11 * layout.labelScale,
          lineHeight: 16 * layout.labelScale }]}>{storyMapCopy.previewLabel}</Text>
      </View>
      <Text accessible={false} style={[styles.readingTime, { fontSize: 11 * layout.labelScale,
        lineHeight: 17 * layout.labelScale }]}>{storyMapCopy.estimatedLength(story.estimatedMinutes)}</Text>
    </MapPressable>
  </View>;
}

const styles = StyleSheet.create({
  bookTarget: { alignItems: 'center', paddingTop: 5, paddingBottom: 7, borderRadius: 12 },
  titlePlaque: { alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'transparent', borderRadius: 10,
    paddingHorizontal: 16, marginTop: -8, minHeight: 52,
    boxShadow: '0 4px 6px #1f0d0899' },
  storyTitle: { ...typography.label, color: '#422a18', textAlign: 'center',
    textShadowColor: '#fffaf0', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 1 },
  storyStatus: { ...typography.body, color: '#745534', textAlign: 'center' },
  readingTime: { ...typography.body, color: '#eddbb7', textAlign: 'center', paddingTop: 5,
    textShadowColor: '#201007', textShadowRadius: 4 },
});
