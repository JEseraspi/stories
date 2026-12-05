import { type ComponentRef, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import {
  BackHandler, Modal, ScrollView, StyleSheet, Text, useWindowDimensions, View, type LayoutRectangle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { homeCopy } from '@/content/locales/en/home';
import { useSceneMeasurements } from '@/layout/useSceneMeasurements';
import { HomeScene } from '@/scenes/HomeScene';
import { HomePanelFrame } from '@/scenes/HomePanelFrame';
import { useSceneActivity } from '@/scenes/useSceneActivity';
import { PageMusicDock } from '@/ui/audio/PageMusicDock';
import { InkSprig } from '@/ui/art/InkSprig';
import { InkPlate } from '@/ui/art/InkPlate';
import { PaperArtwork } from '@/ui/art/PaperArtwork';
import { inkPaint } from '@/ui/art/inkPilot';
import { BrandLogo } from '@/ui/branding/BrandLogo';
import { MoonlitWordmark } from '@/ui/branding/MoonlitWordmark';
import { largerTextMultiplier, typography } from '@/ui/typography';

import { HomeButton } from './HomeButton';
import { HomeMenuIcon } from './HomeMenuIcon';

type Dialog = 'exit' | 'map' | 'settings' | null;
export type HomeScreenProps = {
  nickname?: string;
  active?: boolean;
  gentleMotion?: boolean;
  largerText?: boolean;
  inkArt?: boolean;
  onOpenStoryMap?: () => void;
  onOpenSettings?: () => void;
  musicControl?: ReactNode;
  onRestingChange?: (resting: boolean) => void;
};

/** Home-only presentation. No story session, persistence, or audio is owned here. */
export function HomeScreen({ nickname, active = true, gentleMotion = true, largerText = false, inkArt = false,
  onOpenStoryMap, onOpenSettings, musicControl, onRestingChange }: HomeScreenProps) {
  const { width, height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [dialog, setDialog] = useState<Dialog>(null);
  const [resting, setResting] = useState(false);
  const [contentHeight, setContentHeight] = useState(height);
  const [interfaceRect, setInterfaceRect] = useState<LayoutRectangle | null>(null);
  const [panelRect, setPanelRect] = useState<LayoutRectangle | null>(null);
  const [headingRect, setHeadingRect] = useState<LayoutRectangle | null>(null);
  const [brandRect, setBrandRect] = useState<LayoutRectangle | null>(null);
  const [welcomeRect, setWelcomeRect] = useState<LayoutRectangle | null>(null);
  const [actionsRect, setActionsRect] = useState<LayoutRectangle | null>(null);
  const compositionRef = useRef<ComponentRef<typeof View>>(null);
  const panelRef = useRef<ComponentRef<typeof View>>(null);
  const brandRef = useRef<ComponentRef<typeof View>>(null);
  const welcomeRef = useRef<ComponentRef<typeof View>>(null);
  const actionsRef = useRef<ComponentRef<typeof View>>(null);
  const { motionEnabled } = useSceneActivity(active && !dialog && !resting, gentleMotion);
  const usableHeight = height - insets.top - insets.bottom;
  const short = usableHeight < 560;
  const inkLogoWidth = usableHeight < 360 ? 104 : short ? 145 : 195;
  const textScale = largerText ? largerTextMultiplier : 1;
  const scaledText = (size: number, lineHeight: number) => largerText
    ? { fontSize: size * textScale, lineHeight: lineHeight * textScale } : undefined;
  const logoWidth = short ? Math.min(inkArt ? 178 : 160, width * (inkArt ? 0.34 : 0.25)) : 392;
  const layoutRevision = `${width}:${height}:${fontScale}:${largerText}:${insets.top}:${insets.bottom}:${insets.left}:${insets.right}`;
  const measurementTargets = useMemo(() => short ? [panelRef, brandRef] : [panelRef], [short]);
  const measurementRevision = JSON.stringify([layoutRevision, contentHeight, interfaceRect, panelRect,
    headingRect, brandRect, welcomeRect, actionsRect, nickname, Boolean(musicControl), resting]);
  const measuredAreas = useSceneMeasurements(compositionRef, measurementTargets, measurementRevision);
  // Keep particles out until direct scene-relative measurements are current.
  // Position-only reflow does not reliably produce child onLayout events on web.
  const protectedAreas = measuredAreas ?? [{ x: 0, y: 0, width, height: contentHeight }];

  useEffect(() => {
    if (!active) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!resting) setDialog('exit');
      return true;
    });
    return () => subscription.remove();
  }, [active, resting]);

  if (resting) {
    return (
      <View style={[styles.resting, inkArt && styles.inkResting]}>
        <ScrollView contentContainerStyle={[styles.restingContent, {
          paddingTop: insets.top + (short ? 16 : 48), paddingBottom: insets.bottom + (short ? 16 : 32),
          paddingLeft: insets.left + 28, paddingRight: insets.right + 28,
        }]}>
          <View style={[styles.restingWords, short && styles.shortRestingWords, inkArt && styles.inkRestingNote]}>
            {inkArt && <PaperArtwork />}
            <Text accessible={false} style={[styles.restingMoon, short && styles.shortRestingMoon, inkArt && styles.inkMoon]}>☾</Text>
            <Text accessibilityRole="header" style={[styles.restingTitle, short && styles.shortRestingTitle, inkArt && styles.inkRestingTitle, scaledText(short ? 26 : 32, short ? 36 : 46)]}>{homeCopy.restingTitle(nickname)}</Text>
            <Text style={[styles.restingMessage, short && styles.shortRestingMessage, inkArt && styles.inkRestingMessage, scaledText(short ? 18 : 20, short ? 27 : 30)]}>{homeCopy.restingMessage}</Text>
          </View>
          <View style={styles.returnControl}>
            <HomeButton label={homeCopy.returnHome} icon="back" tone="teal" compact={short} labelScale={textScale} inkArt={inkArt} motionEnabled={false}
              onPress={() => { setResting(false); onRestingChange?.(false); }} />
          </View>
        </ScrollView>
      </View>
    );
  }

  const dialogTitle = dialog === 'exit' ? homeCopy.exitTitle
    : dialog === 'map' ? homeCopy.mapTitle : homeCopy.settings;
  const dialogMessage = dialog === 'exit' ? homeCopy.exitMessage
    : dialog === 'map' ? homeCopy.mapUnavailable : homeCopy.settingsUnavailable;

  return (
    <View style={styles.root}>
      <ScrollView bounces={false} showsVerticalScrollIndicator={false}
        accessibilityElementsHidden={dialog !== null} aria-hidden={dialog !== null}
        importantForAccessibility={dialog ? 'no-hide-descendants' : 'auto'}
        contentContainerStyle={styles.scrollContent}>
        <View testID="home-composition" ref={compositionRef} collapsable={false}
          style={[styles.composition, { minHeight: height }]}
          onLayout={event => setContentHeight(event.nativeEvent.layout.height)}>
          {inkArt ? <InkPlate scene="home" motionEnabled={motionEnabled} /> : <HomeScene width={width} height={contentHeight} bottomInset={insets.bottom + 16}
            motionEnabled={motionEnabled} protectedAreas={protectedAreas} />}
          <View testID="home-interface" onLayout={event => setInterfaceRect(event.nativeEvent.layout)} style={[styles.interface, {
            paddingTop: insets.top + (short ? 8 : 20),
            paddingBottom: insets.bottom + (short ? 8 : musicControl ? 64 : 14),
            paddingLeft: insets.left + (short ? 12 : 22), paddingRight: insets.right + (inkArt ? Math.max(16, width * 0.045) : short ? 12 : 22),
            alignItems: 'flex-end',
            justifyContent: 'center',
          }]}>
            {short && !inkArt && <View ref={brandRef} collapsable={false} testID="home-brand-bounds"
              onLayout={event => setBrandRect(event.nativeEvent.layout)}
              style={{ position: 'absolute', left: insets.left + 16, top: insets.top + 8,
                width: Math.max(0, width * 0.52 - insets.left - 32), alignItems: 'center' }}>
              <BrandLogo compact maxWidth={logoWidth} />
            </View>}
            <View ref={panelRef} collapsable={false} testID="home-menu-panel" onLayout={event => {
              const next = event.nativeEvent.layout;
              setPanelRect(current => current?.x === next.x && current.y === next.y
                && current.width === next.width && current.height === next.height ? current : next);
            }} style={[styles.menuPanel, short && styles.shortPanel, inkArt && styles.inkMenu, inkArt && short && styles.inkShortMenu,
              { width: Math.min(inkArt ? 420 : 460, width * (inkArt ? 0.41 : 0.43)), maxWidth: 460 }]}>
              {inkArt && <PaperArtwork />}
              {!inkArt && <HomePanelFrame width={panelRect?.width ?? 0} height={panelRect?.height ?? 0}
                motionEnabled={motionEnabled} />}
              <View testID="home-heading" onLayout={event => setHeadingRect(event.nativeEvent.layout)}
                style={[styles.heading, short && styles.shortHeading, inkArt && styles.inkHeading]}>
                {inkArt && <MoonlitWordmark maxWidth={inkLogoWidth} />}
                {!short && !inkArt && <View ref={brandRef} collapsable={false} testID="home-brand-bounds"
                  onLayout={event => setBrandRect(event.nativeEvent.layout)}
                  style={[styles.brandBounds, { maxWidth: 392 }]}>
                  <BrandLogo maxWidth={392} />
                </View>}
                <View ref={welcomeRef} collapsable={false} testID="home-welcome"
                  onLayout={event => setWelcomeRect(event.nativeEvent.layout)}
                  style={[styles.welcomePanel, short && styles.shortWelcomePanel, inkArt && styles.inkWelcomePanel]}>
                  <Text style={[styles.welcome, short && styles.shortWelcome, inkArt && { color: inkPaint.pencil }, inkArt && short && !largerText && styles.inkShortWelcome, scaledText(short ? 18 : 20, short ? 26 : 30)]}>{homeCopy.welcome(nickname)}</Text>
                </View>
              </View>
              <View ref={actionsRef} collapsable={false} testID="home-actions"
                onLayout={event => setActionsRect(event.nativeEvent.layout)} style={[styles.actions, short && styles.shortActions, inkArt && styles.inkActions]}>
                <HomeButton label={inkArt ? 'Storybooks' : homeCopy.play} icon={inkArt ? 'book' : 'play'} leadingArtwork={inkArt && <HomeMenuIcon name="book" compact={short} />} compact={short} labelScale={textScale} inkArt={inkArt} motionEnabled={motionEnabled} loopGlow layoutRevision={layoutRevision}
                  onPress={() => onOpenStoryMap ? onOpenStoryMap() : setDialog('map')} />
                <View style={inkArt && styles.inkSecondaryAction}><HomeButton label={homeCopy.settings} icon="settings" tone="violet" leadingArtwork={inkArt && <HomeMenuIcon name="settings" compact={short} />} compact={short} labelScale={textScale} inkArt={inkArt} motionEnabled={motionEnabled} layoutRevision={layoutRevision}
                  onPress={() => onOpenSettings ? onOpenSettings() : setDialog('settings')} /></View>
                <View style={inkArt && styles.inkSecondaryAction}><HomeButton label={inkArt ? 'Goodnight' : homeCopy.exit} icon={inkArt ? 'moon' : 'exit'} tone="teal" leadingArtwork={inkArt && <HomeMenuIcon name="moon" compact={short} />} compact={short} labelScale={textScale} inkArt={inkArt} motionEnabled={motionEnabled} layoutRevision={layoutRevision}
                  onPress={() => setDialog('exit')} /></View>
              </View>
              <View style={{ height: inkArt ? 12 : short ? 8 : 26 }} />
              {inkArt && <View pointerEvents="none" style={styles.menuSprigs}>
                <View style={styles.mirroredSprig}><InkSprig size={31} /></View>
                <InkSprig size={31} />
              </View>}
            </View>
          </View>
          {active && dialog === null && musicControl && <PageMusicDock testID="home-music-dock" side={short ? 'left' : 'right'}>{musicControl}</PageMusicDock>}
        </View>
      </ScrollView>
      <Modal visible={dialog !== null} transparent animationType="none" statusBarTranslucent
        supportedOrientations={['landscape-left', 'landscape-right']} onRequestClose={() => setDialog(null)}>
        <View style={[styles.modalBackdrop, {
          paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24,
          paddingLeft: insets.left + 24, paddingRight: insets.right + 24,
        }]}>
          <ScrollView contentContainerStyle={styles.modalScroll} bounces={false}>
            <View accessibilityViewIsModal style={[styles.dialog, short && styles.shortDialog, inkArt && styles.inkDialog]}>
              {inkArt && <PaperArtwork />}
              <View style={[styles.dialogWords, short && styles.shortDialogWords]}>
              <Text accessible={false} style={[styles.dialogMoon, short && styles.shortDialogMoon, inkArt && styles.inkMoon]}>☾</Text>
              <Text accessibilityRole="header" style={[styles.dialogTitle, short && styles.shortDialogTitle, scaledText(short ? 24 : 28, short ? 32 : 38)]}>{dialogTitle}</Text>
              <Text style={[styles.dialogMessage, short && styles.shortDialogMessage, scaledText(short ? 16 : 18, short ? 24 : 27)]}>{dialogMessage}</Text>
              </View>
              <View style={[styles.dialogActions, short && styles.shortDialogActions]}>
                {dialog === 'exit' && (
                  <HomeButton label={homeCopy.goodnight} icon="moon" compact={short} labelScale={textScale} inkArt={inkArt} motionEnabled={false}
                    onPress={() => { setDialog(null); setResting(true); onRestingChange?.(true); }} />
                )}
                <HomeButton label={dialog === 'exit' ? homeCopy.keepPlaying : homeCopy.backHome}
                  icon="back" tone="teal" compact={short} labelScale={textScale} inkArt={inkArt} motionEnabled={false} onPress={() => setDialog(null)} />
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#09172d' },
  scrollContent: { flexGrow: 1 },
  composition: { flexGrow: 1 },
  interface: { flex: 1 },
  menuPanel: { flexGrow: 0, flexShrink: 0, flexBasis: 'auto', padding: 24, minHeight: 480 },
  shortPanel: { padding: 12, minHeight: 0 },
  shortHeading: { gap: 0, paddingTop: 14, paddingBottom: 10 },
  shortWelcomePanel: { paddingVertical: 4, paddingHorizontal: 8 },
  shortWelcome: { fontSize: 18, lineHeight: 26 },
  shortActions: { gap: 6 },
  heading: { justifyContent: 'center', alignItems: 'center', gap: 14, paddingTop: 32, paddingBottom: 24 },
  brandBounds: { width: '100%', alignSelf: 'center' },
  welcomePanel: { backgroundColor: '#10213d', borderRadius: 18, paddingVertical: 9, paddingHorizontal: 18,
    borderWidth: 1, borderColor: '#a7b8d733' },
  inkMenu: { minHeight: 0, paddingHorizontal: 24 },
  menuSprigs: { position: 'absolute', left: 10, right: 10, bottom: 9, flexDirection: 'row', justifyContent: 'space-between' },
  mirroredSprig: { transform: [{ scaleX: -1 }] },
  inkShortMenu: { paddingVertical: 12 },
  inkHeading: { gap: 2, paddingTop: 4, paddingBottom: 8 },
  inkShortWelcome: { fontSize: 16, lineHeight: 22 },
  inkWelcomePanel: { backgroundColor: 'transparent', borderColor: 'transparent' },
  inkDialog: { backgroundColor: 'transparent', borderColor: 'transparent' },
  welcome: { ...typography.body, fontSize: 20, color: '#fff6e4', textAlign: 'center', lineHeight: 30 },
  actions: { gap: 14 },
  inkActions: { width: '100%', maxWidth: 330, alignSelf: 'center' },
  inkSecondaryAction: { width: '88%', alignSelf: 'center' },
  modalBackdrop: { flex: 1, backgroundColor: '#030b1bd9', justifyContent: 'center' },
  modalScroll: { flexGrow: 1, justifyContent: 'center', alignItems: 'center' },
  dialog: { width: '100%', maxWidth: 460, padding: 22, borderRadius: 32,
    backgroundColor: '#fff2d6', borderColor: '#d7aa54', borderWidth: 2, alignItems: 'center' },
  dialogMoon: { fontSize: 45, color: '#85551b', marginBottom: 12 },
  dialogTitle: { ...typography.heading, fontSize: 28, color: '#382a29', textAlign: 'center' },
  dialogMessage: { ...typography.body, fontSize: 18, lineHeight: 27, color: '#51413c', textAlign: 'center', marginVertical: 18 },
  dialogActions: { alignSelf: 'stretch', gap: 14, marginTop: 8 },
  resting: { flex: 1, backgroundColor: '#0b1629' },
  inkResting: { backgroundColor: inkPaint.midnight },
  inkRestingNote: { padding: 17 },
  inkRestingTitle: { color: inkPaint.pencil },
  inkRestingMessage: { color: inkPaint.quiet },
  inkMoon: { color: inkPaint.accent },
  restingContent: { flexGrow: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 24 },
  restingWords: { flex: 1, justifyContent: 'center', maxWidth: 520, gap: 22 },
  restingMoon: { textAlign: 'center', fontSize: 92, color: '#d6c6a5' },
  restingTitle: { ...typography.heading, color: '#e6dccb', fontSize: 32, textAlign: 'center', lineHeight: 46 },
  restingMessage: { ...typography.body, color: '#bdc6d4', fontSize: 20, textAlign: 'center', lineHeight: 30 },
  returnControl: { width: '40%', maxWidth: 380 },
  shortRestingWords: { gap: 10 },
  shortRestingMoon: { fontSize: 52, lineHeight: 60 },
  shortRestingTitle: { fontSize: 26, lineHeight: 36 },
  shortRestingMessage: { fontSize: 18, lineHeight: 27 },
  dialogWords: { alignItems: 'center' },
  shortDialog: { flexDirection: 'row', maxWidth: 720, gap: 20, padding: 18 },
  shortDialogWords: { flex: 1 },
  shortDialogMoon: { fontSize: 30, marginBottom: 4 },
  shortDialogTitle: { fontSize: 24, lineHeight: 32 },
  shortDialogMessage: { fontSize: 16, lineHeight: 24, marginVertical: 10 },
  shortDialogActions: { width: '45%', alignSelf: 'center', gap: 10, marginTop: 0 },
});
