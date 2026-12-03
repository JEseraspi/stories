import { type ComponentRef, type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo, BackHandler, findNodeHandle, Image, Modal, Platform, ScrollView, StyleSheet,
  Text, useWindowDimensions, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { storyMapCopy, storyMapStories } from '@/content/locales/en/storyMap';
import { storyCatalog, type StoryMapEntry } from '@/content/storyCatalog';
import { storyMapWideBackground } from '@/content/storyMapAssets';
import { getStoryLibraryGridLayout } from '@/layout/storyLibraryGrid';
import { StoryLibraryFox } from '@/scenes/StoryLibraryFox';
import { StoryLibraryLights } from '@/scenes/StoryLibraryLights';
import { motion } from '@/scenes/motion';
import { useAmbientCycle } from '@/scenes/useAmbientCycle';
import { useSceneActivity } from '@/scenes/useSceneActivity';
import { buttonMaterials } from '@/ui/buttons/ButtonSurface';
import { typography } from '@/ui/typography';

import { MapNavigationIcon } from './MapNavigationIcon';
import { MapPressable } from './MapPressable';
import { StoryGridCard } from './StoryGridCard';
import { StoryPreviewPanel } from './StoryPreviewPanel';

export type StoryMapScreenProps = {
  entries?: readonly StoryMapEntry[]; active?: boolean; largerText?: boolean; gentleMotion?: boolean;
  nickname?: string; onBack: () => void; onOpenSettings: () => void;
  musicControl?: ReactNode; onStartStory?: (storyId: string) => void;
  playableStatus?: string; playActionLabel?: string;
};

function focusNativeControl(target: unknown) {
  if (!target) return;
  if (Platform.OS === 'web') {
    const element = target as { focus?: () => void; getAttribute?: (name: string) => string | null;
      setAttribute?: (name: string, value: string) => void };
    if (element.getAttribute?.('tabindex') === null) element.setAttribute?.('tabindex', '-1');
    element.focus?.();
  } else {
    const handle = findNodeHandle(target as Parameters<typeof findNodeHandle>[0]);
    if (typeof handle === 'number') AccessibilityInfo.setAccessibilityFocus(handle);
  }
}

/** The page and selected manuscript survive reflow and modal presentation. */
export function StoryMapScreen({ entries = storyCatalog, active = true, largerText = false, gentleMotion = true,
  onBack, onOpenSettings, musicControl, onStartStory, playableStatus, playActionLabel }: StoryMapScreenProps) {
  const { width, height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const layout = getStoryLibraryGridLayout({ width: width - insets.left - insets.right,
    height: height - insets.top - insets.bottom, fontScale, largerText });
  const [pageIndex, setPageIndex] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [readingId, setReadingId] = useState<string | null>(null);
  const targets = useRef(new Map<string, ComponentRef<typeof MapPressable>>());
  const returnTarget = useRef<string | null>(null);
  const panelHeading = useRef<ComponentRef<typeof Text>>(null);
  const pageScroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const availableEntries = entries.filter(story => Boolean(storyMapStories[story.textKey]));
  const pageCount = Math.max(1, Math.ceil(availableEntries.length / layout.pageSize));
  const currentPage = Math.min(pageIndex, pageCount - 1);
  const pageEntries = availableEntries.slice(currentPage * layout.pageSize, (currentPage + 1) * layout.pageSize);
  const selected = availableEntries.find(story => story.storyId === selectedId);
  // Reconcile catalog replacement before committing a frame with a stale page
  // or manuscript. Window changes do not reset either value.
  if (pageIndex !== currentPage) setPageIndex(currentPage);
  if (selectedId !== null && !selected) {
    setSelectedId(null);
    setReadingId(null);
  }
  const previewOpen = Boolean(active && selected);
  const { motionEnabled: sceneMotionEnabled } = useSceneActivity(active, gentleMotion);
  const motionEnabled = sceneMotionEnabled && !previewOpen;
  const bookClock = useAmbientCycle(motionEnabled && pageEntries.length > 0, motion.storyBooks, 'loop');
  const revision = [width, height, fontScale, largerText, insets.top, insets.bottom, insets.left, insets.right,
    currentPage, selectedId, active].join(':');
  const registerTarget = useCallback((storyId: string, target: ComponentRef<typeof MapPressable> | null) => {
    if (target) targets.current.set(storyId, target); else targets.current.delete(storyId);
  }, []);
  const closePreview = useCallback(() => { setSelectedId(null); setReadingId(null); }, []);
  const openPreview = useCallback((storyId: string) => {
    returnTarget.current = storyId;
    setHighlightedId(storyId); setSelectedId(storyId); setReadingId(null);
  }, []);
  const restoreFocus = useCallback(() => {
    if (!active || selectedId !== null || !returnTarget.current) return;
    // Keep the logical target for onDismiss as well: a web modal's focus-trap
    // cleanup can run after the first animation-frame focus request.
    focusNativeControl(targets.current.get(returnTarget.current));
  }, [active, selectedId]);
  useEffect(() => {
    if (selectedId !== null || !active) return;
    const frame = requestAnimationFrame(restoreFocus);
    return () => cancelAnimationFrame(frame);
  }, [selectedId, active, restoreFocus]);
  useEffect(() => {
    if (!active) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (previewOpen) closePreview(); else onBack();
      return true;
    });
    return () => subscription.remove();
  }, [active, previewOpen, closePreview, onBack]);
  const changePage = (direction: -1 | 1) => {
    if (!active || previewOpen) return;
    setPageIndex(Math.max(0, Math.min(pageCount - 1, currentPage + direction)));
    pageScroll.current?.scrollTo({ y: 0, animated: false });
  };
  const backgroundA11y = { accessibilityElementsHidden: previewOpen,
    importantForAccessibility: previewOpen ? 'no-hide-descendants' as const : 'auto' as const };
  const scale = layout.labelScale;
  const heading = <View style={[styles.header, { minHeight: layout.scrollHeading ? layout.scrolledHeadingHeight : layout.headerHeight,
        paddingVertical: layout.compact ? 4 : 10,
        paddingHorizontal: layout.scrollHeading ? 12 : layout.width < 1000 ? 128 : 205 }]} {...backgroundA11y}>
        <Text accessibilityRole="header" style={[styles.title,
          { fontSize: layout.titleSize * scale, lineHeight: layout.titleSize * scale * 1.25 }]}>{storyMapCopy.title}</Text>
        {!layout.compact && <View pointerEvents="none" accessible={false} style={styles.headingOrnament}>
          <View style={styles.ornamentLine} /><Text style={styles.ornamentStar}>{'✦'}</Text><View style={styles.ornamentLine} />
        </View>}
        <Text style={[styles.subtitle, { fontSize: 15 * scale, lineHeight: 21 * scale }]}>{storyMapCopy.subtitle}</Text>
      </View>;

  return <View style={[styles.root, { paddingLeft: insets.left, paddingRight: insets.right,
    paddingTop: insets.top, paddingBottom: insets.bottom }]}>
    <View style={styles.scene} {...backgroundA11y} aria-hidden={previewOpen}>
      <Image testID="story-map-scenery" source={storyMapWideBackground}
        accessible={false} resizeMode="cover" style={styles.baseScenery} />
      <View pointerEvents="none" accessible={false} style={styles.sceneryShade} />
      <StoryLibraryLights width={layout.width} height={layout.height} motionEnabled={motionEnabled} />
      {layout.scrollHeading || layout.headingInNavigation ? <View style={{ height: layout.headerHeight }} /> : heading}
      <ScrollView ref={pageScroll} testID="story-library-page" bounces={false} showsVerticalScrollIndicator={layout.compact}
        {...backgroundA11y} style={styles.page} contentContainerStyle={{ minHeight: layout.contentHeight,
          paddingHorizontal: layout.padding, paddingVertical: layout.compact ? 4 : 8, justifyContent: layout.scrollHeading ? 'flex-start' : 'center' }}>
        {layout.scrollHeading && heading}
        {pageEntries.length > 0 ? <View testID="story-map-grid" style={{ gap: layout.gap,
          paddingRight: layout.contentPaddingRight - layout.padding }}>
            <View testID="story-map-grid-row-0" style={[styles.gridRow, { gap: layout.gap }]}>
              {pageEntries.map((story, column) => <StoryGridCard key={story.storyId} story={story}
                index={currentPage * layout.pageSize + column} layout={layout} revision={revision}
                clock={bookClock} motionEnabled={motionEnabled}
                disabled={!active || previewOpen} selected={highlightedId === story.storyId}
                onSelect={openPreview} onTarget={registerTarget} />)}
            </View>
        </View> : <View style={styles.empty}>
          <Text accessibilityRole="header" style={styles.emptyTitle}>{storyMapCopy.emptyTitle}</Text>
          <Text style={styles.emptyMessage}>{storyMapCopy.emptyMessage}</Text>
        </View>}
      </ScrollView>
      <View testID="story-library-footer" style={[styles.footer, { minHeight: layout.footerHeight, paddingVertical: layout.compact ? 4 : 8 }]} {...backgroundA11y}>
        {availableEntries.length > 0 && <View testID="story-shelf-controls" style={[styles.pageControls,
          { gap: Math.min(28, layout.width * 0.018), paddingLeft: layout.padding,
            paddingRight: layout.contentPaddingRight }]}>
          <MapPressable gold label={storyMapCopy.previousBooks} layoutRevision={revision}
            disabled={!active || previewOpen || currentPage === 0} onPress={() => changePage(-1)} style={styles.pageButton}>
            <MapNavigationIcon name="back" color={buttonMaterials.gold.text} size={19} />
            <Text accessible={false} style={[styles.pageButtonText, { fontSize: 18 * scale }]}>{storyMapCopy.previousPage}</Text>
          </MapPressable>
          <Text accessibilityLiveRegion="polite" style={[styles.pageCount, layout.headingInNavigation && styles.compactPageCount, { fontSize: (layout.compact ? 15 : 17) * scale }]}>
            {storyMapCopy.collectionPage(currentPage + 1, pageCount)}</Text>
          <MapPressable gold label={storyMapCopy.nextBooks} layoutRevision={revision}
            disabled={!active || previewOpen || currentPage === pageCount - 1} onPress={() => changePage(1)} style={styles.pageButton}>
            <Text accessible={false} style={[styles.pageButtonText, { fontSize: 18 * scale }]}>{storyMapCopy.nextPage}</Text>
            <View style={styles.forwardArrow}><MapNavigationIcon name="back" color={buttonMaterials.gold.text} size={19} /></View>
          </MapPressable>
        </View>}
      </View>
      {layout.fox && <View pointerEvents="none" accessible={false} style={[styles.fox,
        { left: layout.fox.x, top: layout.fox.y, width: layout.fox.width, height: layout.fox.height }]}>
        <StoryLibraryFox bounds={{ ...layout.fox, x: 0, y: 0 }} motionEnabled={motionEnabled} />
      </View>}
      <View testID="story-map-fixed-navigation" style={[styles.fixedNavigation, layout.compact && styles.compactNavigation]} {...backgroundA11y}>
        <MapPressable gold label={storyMapCopy.backHome} layoutRevision={revision} onPress={onBack}
          disabled={!active || previewOpen} style={styles.navButton}>
          <MapNavigationIcon name="back" color={buttonMaterials.gold.text} size={21} />
          <Text accessible={false} style={[styles.navText, { fontSize: 18 * scale }]}>{storyMapCopy.back}</Text>
        </MapPressable>
        {layout.headingInNavigation && <Text accessibilityRole="header"
          style={[styles.title, styles.navigationTitle, { fontSize: 22 * scale, lineHeight: 27 * scale }]}>
          {storyMapCopy.title}
        </Text>}
        <View style={styles.navigationTools}>
          {active && !previewOpen && musicControl && <View testID="story-map-music-dock">{musicControl}</View>}
          <MapPressable gold label={storyMapCopy.settings} layoutRevision={revision} onPress={onOpenSettings}
            disabled={!active || previewOpen} style={styles.settingsButton}>
            <MapNavigationIcon name="settings" size={23} color={buttonMaterials.gold.text} />
          </MapPressable>
        </View>
      </View>
    </View>
    <Modal visible={previewOpen} transparent animationType="none" statusBarTranslucent
      supportedOrientations={['landscape-left', 'landscape-right']} onRequestClose={closePreview}
      onDismiss={restoreFocus} onShow={() => focusNativeControl(panelHeading.current)}>
      <View testID="story-preview-backdrop" style={[styles.modalBackdrop, {
        paddingTop: insets.top + 10, paddingBottom: insets.bottom + 10,
        paddingLeft: insets.left + 12, paddingRight: insets.right + 12 }]} accessibilityViewIsModal
        onAccessibilityEscape={closePreview}>
        {previewOpen && selected && <StoryPreviewPanel key={selected.storyId} selected={selected}
          onClose={closePreview} headingRef={panelHeading} layoutRevision={revision} width={layout.panelWidth}
          height={layout.panelHeight} largerText={largerText}
          {...(playableStatus ? { playableStatus } : {})} {...(playActionLabel ? { playActionLabel } : {})}
          reading={readingId === selected.storyId} onReadingChange={reading => setReadingId(reading ? selected.storyId : null)}
          {...(onStartStory ? { onStartStory } : {})} />}
      </View>
    </Modal>
  </View>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#101725', overflow: 'hidden' },
  scene: { flex: 1, overflow: 'hidden' },
  baseScenery: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  sceneryShade: { ...StyleSheet.absoluteFill, backgroundColor: '#10112455' },
  header: { alignItems: 'center', justifyContent: 'center', paddingVertical: 10, flexShrink: 0 },
  title: { ...typography.heading, color: '#fff1b4', textAlign: 'center',
    textShadowColor: '#164b92', textShadowOffset: { width: 0, height: 3 }, textShadowRadius: 8 },
  headingOrnament: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 14 },
  ornamentLine: { width: 54, height: 1, backgroundColor: '#d6ab50' },
  ornamentStar: { fontSize: 15, color: '#f6d781' },
  subtitle: { ...typography.body, color: '#fff5dd', textAlign: 'center',
    textShadowColor: '#164b92', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 4 },
  page: { flex: 1, minHeight: 0 },
  gridRow: { flexDirection: 'row', alignItems: 'stretch', justifyContent: 'center' },
  footer: { flexShrink: 0, justifyContent: 'center', backgroundColor: '#1e0d0744', paddingVertical: 8 },
  pageControls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  pageButton: { minHeight: 56, flexShrink: 1, minWidth: 56, maxWidth: 240, flexBasis: 200,
    paddingHorizontal: 12, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 5 },
  pageButtonText: { ...typography.label, color: buttonMaterials.gold.text, textAlign: 'center', flexShrink: 1 },
  pageCount: { ...typography.label, color: '#fff4df', textAlign: 'center', flexShrink: 1,
    textShadowColor: '#14090d', textShadowRadius: 4 },
  compactPageCount: { flexShrink: 0 },
  forwardArrow: { transform: [{ rotate: '180deg' }] },
  fox: { position: 'absolute' },
  fixedNavigation: { position: 'absolute', top: 10, left: 14, right: 14, zIndex: 5,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  compactNavigation: { top: 6, left: 10, right: 10, gap: 6 },
  navigationTitle: { flex: 1, minWidth: 0 },
  navigationTools: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  navButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4,
    paddingHorizontal: 14, minHeight: 56 },
  navText: { ...typography.label, color: buttonMaterials.gold.text, includeFontPadding: false },
  settingsButton: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center' },
  empty: { flex: 1, minHeight: 180, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 12 },
  emptyTitle: { ...typography.heading, color: '#fff0c5', fontSize: 25, textAlign: 'center' },
  emptyMessage: { ...typography.body, color: '#fff0d2', fontSize: 18, textAlign: 'center' },
  modalBackdrop: { flex: 1, backgroundColor: '#061129c9', justifyContent: 'center', alignItems: 'center' },
});
