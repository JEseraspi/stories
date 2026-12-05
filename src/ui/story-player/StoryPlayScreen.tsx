import { type ComponentRef, useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, BackHandler, Modal, Platform, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { bibiBellaCopy } from '@/content/locales/en/bibiBella';
import { bibiBellaStory } from '@/content/stories/bibiBella';
import type { StoryCheckpoint } from '@/game/storyTypes';
import { useSceneActivity } from '@/scenes/useSceneActivity';
import { BibiBellaScene } from '@/scenes/BibiBellaScene';
import { InkControlIcon } from '@/ui/art/InkControlIcon';
import { InkSprig } from '@/ui/art/InkSprig';
import { InkPlate, storyPlates } from '@/ui/art/InkPlate';
import { PaperArtwork } from '@/ui/art/PaperArtwork';
import { inkPaint } from '@/ui/art/inkPilot';
import { ButtonSurface } from '@/ui/buttons/ButtonSurface';
import { typography } from '@/ui/typography';
import { MapPressable } from '@/ui/story-map/MapPressable';

import { MoonlitSeal, StorybookCorners, StorybookRule, StorybookSpine } from './StorybookDecor';

type Props = {
  checkpoint: StoryCheckpoint | null; busy: boolean; loading: boolean; error: string | null;
  active: boolean; largerText: boolean; gentleMotion: boolean; nickname?: string;
  onChoose: (id: string, revision: number) => void; onNext: (revision: number) => void;
  onPause: () => Promise<boolean>; onResume: () => void; onLeave: () => void;
  onSettings: () => void; onRetry: () => void; onRestart: () => void;
  inkArt?: boolean;
  onListen?: () => void; onShowChoices?: () => void; speaking?: boolean;
  spokenChoices?: boolean; onPreviewChoice?: (choiceId: string) => void; narrationError?: boolean;
  narrationMuted?: boolean; readTogether?: boolean; narrationFinished?: boolean; narrationReady?: boolean;
};

function SmallIcon({ name, color = '#573c34', size = 25 }: { name: string; color?: string | undefined; size?: number }) {
  return <Svg style={{ position: 'relative' }} accessible={false} aria-hidden width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    {name === 'pause' ? <Path d="M8 5V19M16 5V19" strokeWidth={4} />
      : name === 'stop' ? <Rect x={6} y={6} width={12} height={12} rx={2} fill={color} />
      : name === 'mute' ? <Path d="M4 9H8L13 5V19L8 15H4ZM16 10L21 15M21 10L16 15" />
      : name === 'replay' ? <Path d="M5 9A8 8 0 1 1 5 16M5 3V10H12" />
      : name === 'sound' ? <><Path d="M4 9H8L13 5V19L8 15H4Z" /><Path d="M17 8Q22 12 17 16M16 11Q18 12 16 13" /></>
      : name === 'next' ? <Path d="M4 12H20M14 6L20 12L14 18" />
      : name === 'moon' ? <Path d="M19 15A8 8 0 0 1 9 5A8 8 0 1 0 19 15Z" />
      : name === 'book' ? <><Path d="M12 6Q7 2 2 5V19Q7 16 12 20Q17 16 22 19V5Q17 2 12 6ZM12 6V20" /><Path d="M5 8L9 9M15 9L19 8" /></>
      : <Path d="M14 5L7 12L14 19M8 12H21" />}
  </Svg>;
}

/** Static paint stays outside the native text and interaction tree. */
function StorybookPaint({ paper = false }: { paper?: boolean }) {
  return <View pointerEvents="none" accessible={false} accessibilityElementsHidden
    importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>
    <Svg width="100%" height="100%" accessible={false} focusable={false}>
      <Defs><LinearGradient id={paper ? 'story-paper' : 'story-shade'} x1="0%" y1="0%" x2={paper ? '100%' : '0%'} y2="100%">
        {(paper ? [
          { offset: 0, color: '#ead8b0', opacity: 1 }, { offset: .16, color: '#fff7e5', opacity: 1 },
          { offset: .68, color: '#fff9ed', opacity: 1 }, { offset: 1, color: '#efddb6', opacity: 1 },
        ] : [
          { offset: 0, color: '#0b1839', opacity: .82 }, { offset: .34, color: '#102042', opacity: 0 },
          { offset: .8, color: '#102042', opacity: 0 }, { offset: 1, color: '#091729', opacity: .6 },
        ]).map(stop => <Stop key={stop.offset} offset={stop.offset} stopColor={stop.color} stopOpacity={stop.opacity} />)}
      </LinearGradient></Defs>
      <Rect width="100%" height="100%" fill={`url(#${paper ? 'story-paper' : 'story-shade'})`} />
    </Svg>
  </View>;
}

function BeeChoiceGlyph({ buzzing }: { buzzing: boolean }) {
  return <>
    <Path d="M17 17C8 15 7 6 12 7C17 7 19 12 20 16M20 16C19 10 21 5 25 6C30 8 26 14 23 17"
      fill="#fff4df" />
    <Path d="M8 23Q10 17 17 17H24A7 7 0 0 1 24 31H17Q10 31 8 25L5 26V23Z" fill="#f3cf83" />
    <Path d="M14 19Q11 24 14 29M19 18Q16 24 19 30M27 18L30 14M23 17L24 13" />
    <Circle cx={26} cy={23} r={0.7} />
    {buzzing && <Path d="M32 9Q36 11 35 15M35 6Q40 10 38 16" />}
  </>;
}

/** Large picture cues accompany short, native labels. No scenic precision tap is required. */
function ChoicePicture({ index, sceneId, compact = false, inkArt = false }: {
  index: number; sceneId: string; compact?: boolean; inkArt?: boolean;
}) {
  const color = inkArt ? inkPaint.indigo : index === 0 ? '#9b6518' : '#376f8f';
  const size = compact ? 27 : 38;
  return <View testID={`story-choice-picture-${index}`} accessible={false} importantForAccessibility="no-hide-descendants"
    style={[styles.choicePicture, compact && inkStyles.compactPicture,
      { backgroundColor: inkArt ? inkPaint.tint : index === 0 ? '#fff0be' : '#e2f3f9' }]}>
    <Svg accessible={false} width={size} height={size} viewBox="0 0 40 40" fill="none" stroke={color}
      strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
      {sceneId === 'dewdrop' && (index === 0
        ? <Path d="M20 5C17 12 10 18 10 25A10 10 0 0 0 30 25C30 18 23 12 20 5ZM15 25Q15 29 19 30" fill="#a8dceb" />
        : <>
          <Path d="M5 20Q17 10 35 20Q21 30 5 20Z" fill="#a8dceb" />
          <Path d="M5 20Q19 25 35 20Q30 35 19 34Q10 33 5 20Z" fill="#b7d59a" />
          <Path d="M5 20L2 17M12 25Q20 31 28 25M18 28L16 31M23 28L25 30" />
        </>)}
      {sceneId === 'evening-path' && (index === 0
        ? <BeeChoiceGlyph buzzing={false} />
        : <>
          <Path d="M20 20C2-3 1 28 19 22C4 39 24 36 20 20C37-3 39 28 21 22C36 39 16 36 20 20Z" fill="#a6d3eb" />
          <Path d="M20 16V28" />
        </>)}
      {sceneId === 'daisy-garden' && index === 1 && <BeeChoiceGlyph buzzing />}
      {sceneId === 'goodnight-promise' && index === 1 && <>
        <Path d="M4 25Q9 17 13 22Q17 18 23 25Q14 36 4 25Z" fill="#edb3a7" />
        <Path d="M4 25Q11 28 16 25Q19 24 23 25" />
        <Path d="M29 19L23 12C19 6 26 3 29 8C32 3 39 6 35 12Z" fill="#edb3a7" />
      </>}
      {(sceneId === 'daisy-garden' || sceneId === 'goodnight-promise') && index === 0 &&
        <Path d="M12 24V15Q12 12 15 14L18 20V8Q18 4 21 8V19L24 7Q27 4 28 9L26 21L30 14Q33 12 33 16L31 29Q29 36 21 35Q15 34 11 29L6 23Q5 19 9 21Z" fill="#f3cf83" />}
    </Svg>
  </View>;
}

export function StoryPlayScreen({ checkpoint, busy, loading, error, active, largerText, gentleMotion,
  nickname, inkArt = false, onChoose, onNext, onPause, onResume, onLeave, onSettings, onRetry, onRestart,
  onListen, onShowChoices, speaking = false, spokenChoices = false, onPreviewChoice, narrationError = false,
  narrationMuted = false, readTogether = false, narrationFinished = true, narrationReady = true }: Props) {
  const { width, height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [resting, setResting] = useState(false);
  const [revealedDewdropRun, setRevealedDewdropRun] = useState<string | null>(null);
  const [restartConfirm, setRestartConfirm] = useState(false);
  const [choicePreview, setChoicePreview] = useState<{ context: string; id: string | null }>({ context: '', id: null });
  const [screenReader, setScreenReader] = useState(false);
  const [stageSize, setStageSize] = useState<{ width: number; height: number } | null>(null);
  const readingScroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const sceneIndex = Math.max(0, bibiBellaStory.scenes.findIndex(scene => scene.id === checkpoint?.sceneId));
  const scene = bibiBellaStory.scenes[sceneIndex]!;
  const copy = bibiBellaCopy as Readonly<Record<string, string>>;
  const paused = checkpoint?.paused ?? false;
  const feedback = checkpoint?.phase === 'feedback';
  const complete = checkpoint?.phase === 'complete';
  const overlay = paused || resting || restartConfirm;
  const { motionEnabled: inkMotionEnabled } = useSceneActivity(inkArt && active && !overlay, gentleMotion);
  const usableWidth = Math.max(0, width - insets.left - insets.right);
  const usableHeight = Math.max(0, height - insets.top - insets.bottom);
  const short = usableHeight < 470;
  const wideDialog = usableWidth >= (inkArt && !largerText && fontScale <= 1.2 ? 460 : 640);
  const dialogTextScale = largerText ? 1.16 : 1;
  const dialogLinkWidth = 120 * Math.max(1, fontScale) * dialogTextScale;
  const compactToolbar = usableWidth < 740 || fontScale > 1.6;
  const bookInset = short ? 8 : usableWidth >= 900 ? 20 : 12;
  const spreadWidth = Math.max(1, usableWidth - bookInset * 2 - 2);
  const panelWidth = Math.min(spreadWidth, 520, Math.max(Math.min(300, spreadWidth * .6), spreadWidth * (short ? .48 : .4)));
  const simpleChoices = panelWidth < 280 || fontScale > 1.3;
  const stageWidth = Math.max(1, spreadWidth - panelWidth);
  const stageHeight = Math.max(1, usableHeight - (short ? 66 : 88) - bookInset - 8);
  const captionInReading = short || largerText || fontScale > 1.2;
  const textSize = largerText ? 25 : short ? 19 : 22;
  const revision = `${width}:${height}:${fontScale}:${largerText}:${insets.left}:${insets.right}:${insets.top}:${insets.bottom}:${checkpoint?.revision}:${overlay}`;
  const disabled = busy || !active || overlay || loading || !!error;
  const listenLabel = speaking ? 'Stop reading' : narrationMuted ? 'Turn sound on'
    : readTogether || !narrationFinished || narrationError ? 'Read to me' : 'Replay narration';
  const listenText = speaking ? 'Stop' : narrationMuted ? 'Sound on'
    : readTogether || !narrationFinished || narrationError ? 'Read to me' : 'Replay';
  const previewContext = `${checkpoint?.runId}:${scene.id}:${checkpoint?.phase}:${paused}`;
  const previewedChoiceId = choicePreview.context === previewContext ? choicePreview.id : null;
  if (choicePreview.context !== previewContext) setChoicePreview({ context: previewContext, id: null });
  const choiceHelp = spokenChoices && (!screenReader || Platform.OS === 'web') && !!onPreviewChoice;
  const compactDecision = inkArt && short && !!checkpoint && (!speaking || !!previewedChoiceId) && !feedback && !complete;
  const chosenIndex = scene.choices.findIndex(choice => choice.id === checkpoint?.choices[`${scene.id}:${scene.choiceSlotId}`]);
  const dockActions = inkArt && short && !largerText && fontScale <= 1.35;
  const handleBack = useCallback(() => {
    if (busy || !active) return;
    if (resting) onLeave();
    else if (restartConfirm) setRestartConfirm(false);
    else if (paused) onResume();
    else void onPause();
  }, [active, busy, resting, restartConfirm, paused, onLeave, onResume, onPause]);
  useEffect(() => {
    let mounted = true;
    void AccessibilityInfo.isScreenReaderEnabled().then(enabled => { if (mounted) setScreenReader(enabled); })
      .catch(() => { if (mounted) setScreenReader(true); });
    const subscription = AccessibilityInfo.addEventListener('screenReaderChanged', setScreenReader);
    return () => { mounted = false; subscription.remove(); };
  }, []);
  useEffect(() => {
    readingScroll.current?.scrollTo({ y: 0, animated: false });
  }, [scene.id, feedback, complete, compactDecision]);
  useEffect(() => {
    if (!active) return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      handleBack();
      return true;
    });
    return () => back.remove();
  }, [active, handleBack]);

  const button = (label: string, action: () => void, icon?: string, secondary = false, dialogAction = false) =>
    <MapPressable label={label} layoutRevision={revision} disabled={busy || !active}
      onPress={action} inkFocus={inkArt} style={[styles.action, secondary && styles.secondary,
        inkArt && (secondary ? inkStyles.secondary : inkStyles.action),
        dialogAction && styles.modalAction, dialogAction && dockActions && inkStyles.compactDialogButton,
        simpleChoices && !dialogAction && styles.simpleAction,
        dockActions && !dialogAction && inkStyles.dockAction]}>
      <ButtonSurface tone={secondary ? 'teal' : 'gold'} flat={inkArt ? (secondary ? 'paper' : 'ink') : undefined} style={[StyleSheet.absoluteFill, styles.actionPaint]} />
      <Text accessible={false} style={[styles.actionLabel, secondary && styles.secondaryLabel,
        inkArt && (secondary ? inkStyles.pencil : inkStyles.light),
        dialogAction && { fontSize: 20 * dialogTextScale, lineHeight: 29 * dialogTextScale }]}>{label}</Text>
      {icon && (inkArt || !simpleChoices || dialogAction) && <SmallIcon name={icon} color={inkArt ? (secondary ? inkPaint.pencil : inkPaint.light) : secondary ? '#fff3d4' : '#55351e'} />}
    </MapPressable>;
  const dialogButton = (label: string, action: () => void, icon?: string, secondary = false) =>
    button(label, action, icon, secondary, true);

  const endingActions = <>
    {button('Goodnight', () => { void onPause().then(saved => { if (saved) setResting(true); }); }, 'moon')}
    {button('Storybooks', onLeave, 'book', true)}
    <MapPressable label="Read story again" layoutRevision={revision} disabled={busy} inkFocus={inkArt}
      onPress={() => { void onPause().then(saved => { if (saved) setRestartConfirm(true); }); }}
      style={[styles.textButton, dockActions && inkStyles.dockAction]}>
      <Text style={[styles.textButtonLabel, inkArt && inkStyles.pencil]}>Read again</Text>
    </MapPressable>
  </>;
  const advance = checkpoint && <MapPressable label={sceneIndex === 3 ? 'Finish story' : 'Next page'}
    layoutRevision={revision} onPress={() => onNext(checkpoint.revision)} disabled={disabled} inkFocus={inkArt}
    style={[styles.action, inkArt && inkStyles.action, dockActions && inkStyles.dockAction]}>
    <ButtonSurface flat={inkArt ? 'ink' : undefined} style={[StyleSheet.absoluteFill, styles.actionPaint]} />
    <Text style={[styles.actionLabel, inkArt && inkStyles.light]}>{sceneIndex === 3 ? 'Sleep tight' : 'Next page'}</Text>
    <SmallIcon name={sceneIndex === 3 ? 'moon' : 'next'} color={inkArt ? inkPaint.light : undefined} />
  </MapPressable>;
  const showChoices = onShowChoices && button('Show choices', onShowChoices, 'next');
  const showPromptAction = speaking && !previewedChoiceId && !feedback && !complete;
  const dewdropOpening = inkArt && checkpoint?.phase === 'awaiting_input' && scene.id === 'dewdrop'
    && revealedDewdropRun !== checkpoint.runId && !loading && !error && Boolean(onShowChoices)
    && !largerText && fontScale <= 1.35;
  const hasDock = !dewdropOpening && dockActions && checkpoint && !loading && !error && (feedback || complete || showPromptAction);
  const revealDewdrop = () => {
    if (!checkpoint) return;
    setRevealedDewdropRun(checkpoint.runId);
    if (speaking) onShowChoices?.();
  };

  return <View style={[styles.root, inkArt && inkStyles.shell, { paddingTop: insets.top, paddingBottom: insets.bottom,
    paddingLeft: insets.left, paddingRight: insets.right }]}>
    <View style={styles.playSurface} accessibilityElementsHidden={overlay}
      importantForAccessibility={overlay ? 'no-hide-descendants' : 'auto'} aria-hidden={overlay}>
      {inkArt && <PaperArtwork variant="grain" />}
      <View testID="story-play-toolbar" style={[styles.topBar, { minHeight: short && inkArt ? 54 : short ? 66 : 88 },
        compactToolbar && styles.compactToolbar, inkArt && inkStyles.toolbar,
        dewdropOpening && inkStyles.dewdropToolbar]}>
        {inkArt && <PaperArtwork variant="strip" />}
        <MapPressable label="Pause story" layoutRevision={revision} onPress={onPause} disabled={disabled || complete}
          style={[styles.toolbarButton, inkArt && inkStyles.toolbarButton, !compactToolbar && styles.pauseButton]}>
          <SmallIcon name="pause" color={inkArt ? inkPaint.light : "#ffdf9c"} size={20} />
          {!compactToolbar && <Text accessible={false} style={[styles.narrationButtonText, inkArt && inkStyles.light]}>Pause</Text>}
        </MapPressable>
        {!compactToolbar && <View style={styles.heading}>
          <Text style={[styles.bookTitle, inkArt && inkStyles.bookTitle]}>Bibi & Bella</Text>
          <Text style={[styles.bookSubtitle, inkArt && inkStyles.quiet]}>A Goodnight Promise</Text>
        </View>}
        <View accessible accessibilityLabel={`Part ${sceneIndex + 1} of 4`}
          style={[styles.progress, compactToolbar && styles.compactProgress]}>
          {compactToolbar ? <View style={inkStyles.chapterSummary}>
            {inkArt && <View style={inkStyles.chapterMarks} aria-hidden>
              {[0, 1, 2, 3].map(index => <View key={index} style={[inkStyles.chapterMark,
                index < sceneIndex && inkStyles.chapterRead, index === sceneIndex && inkStyles.chapterCurrent]}>
                {index === sceneIndex && <View style={inkStyles.chapterCenter} />}
              </View>)}
            </View>}
            <Text accessible={false} style={[styles.compactProgressText, inkArt && inkStyles.pencil]}>{sceneIndex + 1} / 4</Text>
          </View>
            : [0, 1, 2, 3].map(index => <View key={index} style={styles.progressStep}>
              {index > 0 && <View style={[styles.progressThread, index <= sceneIndex && styles.progressThreadReached, inkArt && inkStyles.thread]} />}
              <View style={[styles.progressBead, index <= sceneIndex && styles.progressReached,
                index === sceneIndex && styles.progressCurrent, inkArt && inkStyles.bead, inkArt && index <= sceneIndex && inkStyles.beadReached]}>
                <Text accessible={false} style={[styles.progressNumber, index <= sceneIndex && styles.progressNumberReached, inkArt && (index <= sceneIndex ? inkStyles.pencil : inkStyles.light)]}>
                  {index < sceneIndex ? '✦' : index + 1}</Text>
              </View>
            </View>)}
        </View>
        {onListen && <MapPressable label={listenLabel}
          layoutRevision={revision} onPress={onListen} disabled={disabled || !narrationReady}
          style={[styles.toolbarButton, inkArt && inkStyles.toolbarButton, !compactToolbar && styles.narrationButton]}>
          <SmallIcon name={speaking ? 'stop' : narrationMuted ? 'mute' : narrationFinished ? 'replay' : 'sound'} color={inkArt ? inkPaint.light : "#ffdf9c"} size={21} />
          {!compactToolbar && <Text accessible={false} style={[styles.narrationButtonText, inkArt && inkStyles.light]}>{listenText}</Text>}
        </MapPressable>}
      </View>
      <View style={[styles.storyBody, { paddingHorizontal: bookInset, paddingBottom: bookInset }]}>
      <View style={[styles.bookSpread, inkArt && inkStyles.bookSpread]}>
        <View style={styles.stage} testID="story-play-stage" onLayout={event => {
          const { width: measuredWidth, height: measuredHeight } = event.nativeEvent.layout;
          if (measuredWidth >= 0 && measuredHeight >= 0) setStageSize(current =>
            current?.width === measuredWidth && current.height === measuredHeight ? current
              : { width: measuredWidth, height: measuredHeight });
        }}>
          {inkArt ? <InkPlate key={complete ? 'ending' : scene.id}
            scene={complete ? 'ending' : storyPlates[scene.id] ?? 'daisy-garden'}
            motionEnabled={inkMotionEnabled} feedback={feedback} dewdropCue={dewdropOpening} /> : <BibiBellaScene sceneId={scene.id} phase={checkpoint?.phase ?? 'awaiting_input'}
            narrating={speaking}
            reactionKey={`${checkpoint?.runId ?? 'loading'}:${scene.id}:${scene.choiceSlotId}`}
            {...(checkpoint?.choices[`${scene.id}:${scene.choiceSlotId}`]
              ? { selectedChoiceId: checkpoint.choices[`${scene.id}:${scene.choiceSlotId}`] } : {})}
            active={active && !overlay} gentleMotion={gentleMotion}
            width={stageSize?.width ?? stageWidth} height={stageSize?.height ?? stageHeight} />}
          {!inkArt && <StorybookPaint />}
          {inkArt && feedback && chosenIndex >= 0 && <View pointerEvents="none" accessible={false}
            style={inkStyles.confirmation} testID="story-confirmed-picture">
            <ChoicePicture index={chosenIndex} sceneId={scene.id} inkArt compact />
            <Svg width={24} height={24} viewBox="0 0 24 24" accessible={false}>
              <Path d="m4 12 5 5L21 5" fill="none" stroke={inkPaint.light} strokeWidth={3} strokeLinecap="round" />
            </Svg>
          </View>}
          <View pointerEvents="none" style={[styles.stageFrame, inkArt && inkStyles.stageFrame]}>{!inkArt && <StorybookCorners color="#f4d18a" inset={0} />}</View>
          {dewdropOpening && <View style={inkStyles.dewdropBannerSlot} pointerEvents="box-none">
            <MapPressable label={copy['dewdrop.findPrompt']!} hint="Open the story choices" layoutRevision={revision}
              onPress={revealDewdrop} disabled={disabled} inkFocus style={inkStyles.dewdropBanner}>
              <PaperArtwork variant="grain" style={inkStyles.dewdropBannerArtwork} />
              <Text accessible={false} style={[inkStyles.dewdropBannerText, short && inkStyles.dewdropBannerTextShort]}>
                {copy['dewdrop.findPrompt']}
              </Text>
              <View style={inkStyles.dewdropIcon}>
                <InkControlIcon name="tap" color={inkPaint.light} size={25} />
              </View>
            </MapPressable>
          </View>}
          {!inkArt && !captionInReading && <View pointerEvents="none" accessible={false} accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants" style={styles.sceneCaption}>
            <View style={styles.sceneEyebrow}><View style={styles.captionLine} />
              <Text style={styles.sceneNumber}>OUR LITTLE ADVENTURE</Text><View style={styles.captionLine} /></View>
            <Text style={styles.sceneTitle}>{copy[scene.titleKey]}</Text>
            <Text accessible={false} style={styles.captionStar}>✧</Text>
          </View>}
        </View>
        {!dewdropOpening && <View style={[styles.readingPanel, { width: panelWidth }, inkArt && inkStyles.readingPaper]}>
          {inkArt && <PaperArtwork style={inkStyles.readingArtwork} />}
          {!inkArt && <StorybookPaint paper />}
          {!inkArt && <StorybookSpine />}
          {!inkArt && <View pointerEvents="none" style={styles.pageFrame} />}
          {!short && !inkArt && <StorybookCorners inset={10} size={44} />}
          <ScrollView ref={readingScroll} testID="story-play-reading"
            style={[styles.readingScroll, { marginVertical: compactDecision ? 4 : short ? 12 : 22 }]} bounces={false}
            contentContainerStyle={[styles.readingContent, { paddingHorizontal: compactDecision ? 10 : short ? 22 : 36,
              paddingTop: compactDecision ? 6 : short ? 12 : 16, paddingBottom: short ? 12 : 16 }]}>
            {loading || !checkpoint ? <View style={styles.message}>
              <Text accessibilityRole="header" style={styles.panelTitle}>{error ? 'A little pause' : 'Opening our story…'}</Text>
              <Text style={styles.helper}>{error ?? 'Bibi and Bella will be here in a moment.'}</Text>
              {error && button('Try again', onRetry)}
              {error && button('Storybooks', onLeave, 'back', true)}
            </View> : <>
              {!compactDecision && !(inkArt && short) && <View style={styles.readingHeader}>
                <View style={[styles.chapterBadge, inkArt && inkStyles.badge]}><SmallIcon name={complete ? 'moon' : 'book'} color={inkArt ? inkPaint.accent : "#956c2b"} size={18} /></View>
                <Text style={[styles.partLabel, inkArt && inkStyles.quiet]}>{complete ? 'SWEET DREAMS' : `CHAPTER ${['ONE', 'TWO', 'THREE', 'FOUR'][sceneIndex]}`}</Text>
                <View style={[styles.headerRule, inkArt && inkStyles.thread]} />
              </View>}
              {!complete && !compactDecision && !(inkArt && short && feedback) && <Text accessibilityRole="header" style={[styles.chapterTitle, inkArt && inkStyles.chapterTitle,
                short && !largerText && fontScale <= 1.2 && { fontSize: 25, lineHeight: 33 }]}>{copy[scene.titleKey]}</Text>}
              {!inkArt && !compactDecision && !speaking && onListen && (narrationMuted || readTogether || narrationError) && <View style={[styles.narrationCard, inkArt && inkStyles.panel]}>
                <Text accessibilityLiveRegion="polite" style={styles.helper}>
                  {narrationMuted ? 'Story sound is off. Let’s turn it on to listen.'
                    : narrationError ? 'Let’s try the storyteller again. You can still read together.'
                      : 'Would you like to hear the story?'}</Text>
                <MapPressable label="Read this page aloud" layoutRevision={revision}
                  onPress={onListen} disabled={disabled || !narrationReady} inkFocus={inkArt} style={[styles.action, inkArt && inkStyles.action]}>
                  <ButtonSurface flat={inkArt ? "ink" : undefined} style={[StyleSheet.absoluteFill, styles.actionPaint]} />
                  <SmallIcon name="sound" color={inkArt ? inkPaint.light : undefined} /><Text accessible={false} style={[styles.actionLabel, inkArt && inkStyles.light]}>
                    {narrationMuted ? 'Turn sound on' : 'Read to me'}</Text>
                </MapPressable>
              </View>}
              {complete ? <>
                <Text accessibilityRole="header" style={[styles.panelTitle, styles.endingTitle, inkArt && inkStyles.endTitle, inkArt && short && !largerText && inkStyles.compactEndTitle]}>Goodnight, friends.</Text>
                <Text style={[styles.storyText, inkArt && inkStyles.pencil, { fontSize: textSize, lineHeight: textSize * 1.55 }]}>
                  {copy[bibiBellaStory.endingTextKey]}</Text>
                <View style={[styles.endingSeal, short && styles.shortEndingSeal]}>
                  {inkArt ? <InkSprig /> : <MoonlitSeal />}
                  <Text style={[styles.endingText, inkArt && inkStyles.pencil]}>{nickname ? `Sweet dreams, ${nickname}.` : 'Sweet dreams, little friend.'}</Text>
                  {!inkArt && <View style={styles.endingRule}><StorybookRule /></View>}
                </View>
                {!hasDock && endingActions}
              </> : <>
                {!compactDecision && <>
                  <Text accessibilityLiveRegion="polite" style={[styles.storyText, inkArt && inkStyles.pencil,
                    { fontSize: textSize, lineHeight: textSize * 1.55 }]}>
                    {feedback && checkpoint.responseTextKey ? copy[checkpoint.responseTextKey] : copy[scene.textKey]}</Text>
                  {!inkArt && <View style={styles.divider}><StorybookRule /></View>}
                </>}
                {feedback ? <>
                  {!hasDock && advance}
                </> : speaking && !previewedChoiceId && onShowChoices ? <>
                  <Text style={styles.helper}>Listen with Bibi and Bella, or pick a choice.</Text>
                  {!hasDock && showChoices}
                </> : <>
                  <View style={inkArt && inkStyles.promptSheet}>
                    {inkArt && <PaperArtwork variant="strip" style={inkStyles.promptArtwork} />}
                    <Text accessibilityRole="header" style={[styles.prompt, inkArt && inkStyles.pencil, compactDecision && inkStyles.compactPrompt,
                      { fontSize: largerText ? 23 : compactDecision ? 18 : 20 }]}>{copy[scene.promptKey]}</Text>
                  </View>
                  {!compactDecision && choiceHelp && <Text style={[styles.choiceHint, inkArt && inkStyles.quiet]}>Tap to listen. Tap again to choose.</Text>}
                  <View style={[styles.choices, compactDecision && inkStyles.compactChoices]}>{scene.choices.map((choice, index) =>
                    <MapPressable key={choice.id} label={copy[choice.labelKey] ?? choice.id}
                      hint="Choose this part of the story" layoutRevision={revision} disabled={disabled}
                      selected={previewedChoiceId === choice.id} pressedState={previewedChoiceId === choice.id}
                      onPress={pointerClick => {
                        if (choiceHelp && (!screenReader || pointerClick) && previewedChoiceId !== choice.id) {
                          setChoicePreview({ context: previewContext, id: choice.id }); onPreviewChoice?.(choice.id);
                        } else onChoose(choice.id, checkpoint.revision);
                      }}
                      inkFocus={inkArt} style={[styles.choice, !inkArt && index === 1 && styles.blueChoice, inkArt && inkStyles.choice,
                        simpleChoices && styles.simpleChoice, inkArt && simpleChoices && inkStyles.compactChoice,
                        previewedChoiceId === choice.id && (inkArt ? inkStyles.previewedChoice : styles.previewedChoice)]}>
                      {inkArt && previewedChoiceId !== choice.id && <PaperArtwork variant="grain" style={inkStyles.choiceArtwork} />}
                      {(inkArt || !simpleChoices) && <ChoicePicture index={index} sceneId={scene.id}
                        inkArt={inkArt} compact={simpleChoices} />}
                      <View style={styles.choiceWords}>
                        <Text accessible={false} style={[styles.choiceLabel, inkArt && inkStyles.pencil, compactDecision && inkStyles.compactChoiceLabel, { fontSize: largerText ? 22 : 19 }]}>{copy[choice.labelKey]}</Text>
                        {previewedChoiceId === choice.id && <Text accessible={false} style={[styles.confirmHint, inkArt && inkStyles.pencil, compactDecision && inkStyles.compactConfirmHint]}>Tap again to choose</Text>}
                      </View>
                      {!simpleChoices && <View style={styles.choiceArrow}><SmallIcon name="next" size={18} color={inkArt ? inkPaint.accent : undefined} /></View>}
                    </MapPressable>)}</View>
                  {compactDecision && <Text accessibilityLiveRegion="polite" style={[styles.storyText, inkStyles.pencil, inkStyles.compactStory,
                    { fontSize: textSize, lineHeight: textSize * 1.55 }]}>{copy[scene.textKey]}</Text>}
                </>}
              </>}
              {busy && <Text accessibilityLiveRegion="polite" style={styles.saveNote}>Keeping your place…</Text>}
              {error && <View accessibilityRole="alert" style={styles.error}>
                <Text style={styles.helper}>We could not keep your place. Please try again.</Text>
                {button('Try again', onRetry)}
              </View>}
              {!inkArt && <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
                style={styles.pageFolio}>
                <View style={styles.folioLine} /><Text style={styles.folioText}>{complete ? 'The end' : `— ${sceneIndex + 1} —`}</Text>
                <View style={styles.folioLine} />
              </View>}
            </>}
          </ScrollView>
        </View>}
      </View>
      </View>
      {hasDock && <View testID="story-page-actions" style={inkStyles.dock}>
        {complete ? endingActions : feedback ? advance : showChoices}
      </View>}
    </View>
    <Modal testID="story-pause-modal" visible={active && overlay} transparent animationType="none" statusBarTranslucent
      supportedOrientations={['landscape-left', 'landscape-right']}
      onRequestClose={handleBack}>
      <View style={[styles.modalBackdrop, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 12,
        paddingLeft: insets.left + 20, paddingRight: insets.right + 20 }]}
        accessibilityViewIsModal>
        <ScrollView testID="story-pause-scroll" style={styles.modalViewport}
          contentContainerStyle={styles.modalScroll} bounces={false}>
          <View testID="story-pause-card" onAccessibilityEscape={handleBack}
            style={[styles.modalCard, inkArt && inkStyles.paperPanel, wideDialog && styles.wideModalCard, short && styles.shortModalCard, dockActions && inkStyles.compactDialog]}>
            {inkArt && <PaperArtwork />}
            <View testID="story-pause-copy" style={[styles.modalCopy, wideDialog && styles.wideModalCopy]}>
              <Text accessible={false} style={[styles.modalMoon, inkArt && inkStyles.pencil]}>{resting ? '☾' : restartConfirm ? '✿' : '☁'}</Text>
              <Text accessibilityRole="header" style={[styles.modalTitle, inkArt && inkStyles.pencil,
                { fontSize: 27 * dialogTextScale, lineHeight: 38 * dialogTextScale }]}>{resting ? 'Goodnight, little friend.'
                : restartConfirm ? 'Begin again?' : 'A little rest'}</Text>
              <Text style={[styles.modalText, inkArt && inkStyles.quiet, { fontSize: 16 * dialogTextScale, lineHeight: 25 * dialogTextScale }]}>
                {resting ? 'Your place is safe. Rest your eyes.'
                  : restartConfirm ? 'Your finished-story star will stay.' : 'Bibi and Bella will wait for you.'}</Text>
            </View>
            <View testID="story-pause-actions" style={[styles.modalActions, wideDialog && styles.wideModalActions, dockActions && inkStyles.compactDialogActions]}>
              {error && <View accessibilityRole="alert" style={styles.error}>
                <Text style={[styles.helper, { fontSize: 17 * dialogTextScale, lineHeight: 27 * dialogTextScale }]}>
                  We could not keep your place yet. Please try again.</Text>
                {dialogButton('Try again', onRetry)}
              </View>}
              {resting ? dialogButton('Back to storybooks', onLeave, 'back')
                : restartConfirm ? <>{dialogButton('Start again', () => { setRestartConfirm(false); onRestart(); })}
                  {dialogButton('Keep my place', () => setRestartConfirm(false), undefined, true)}</>
                  : <>{dialogButton('Keep playing', onResume, 'next')}
                    <View style={[styles.pauseLinks, dockActions && inkStyles.compactDialogActions]}>
                      <View style={[styles.pauseLink, { flexBasis: dialogLinkWidth }]}>
                        {dialogButton('Storybooks', onLeave, undefined, true)}</View>
                      <View style={[styles.pauseLink, { flexBasis: dialogLinkWidth }]}>
                        {dialogButton('Settings', onSettings, undefined, true)}</View>
                    </View>
                    <MapPressable label="Say goodnight" layoutRevision={revision} disabled={busy || !active}
                      onPress={() => setResting(true)} style={[styles.textButton, styles.modalTextButton, dockActions && inkStyles.compactDialogTextButton]}>
                      <Text accessible={false} style={[styles.textButtonLabel,
                        { fontSize: 17 * dialogTextScale, lineHeight: 26 * dialogTextScale }]}>Say goodnight</Text>
                    </MapPressable></>}
            </View>
          </View>
        </ScrollView>
      </View>
    </Modal>
  </View>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#101d32' }, playSurface: { flex: 1 },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 20, paddingHorizontal: 24,
    paddingVertical: 5, backgroundColor: '#101d32' },
  compactToolbar: { gap: 8, paddingHorizontal: 8 },
  toolbarButton: { borderWidth: 1, borderColor: '#8d7954', backgroundColor: '#1d3047',
    alignItems: 'center', justifyContent: 'center', borderRadius: 28 },
  pauseButton: { flexDirection: 'row', gap: 8, paddingHorizontal: 16 },
  narrationButton: { minWidth: 128, maxWidth: 172, flexDirection: 'row', gap: 8, paddingHorizontal: 16 },
  narrationButtonText: { ...typography.label, color: '#f9e9c9', fontSize: 14, lineHeight: 20, flexShrink: 1, textAlign: 'center' },
  narrationCard: { padding: 14, backgroundColor: '#f1e3c6', borderWidth: 1, borderColor: '#d6bc83', borderRadius: 18, marginBottom: 16 },
  heading: { flex: 1, minWidth: 0 }, bookTitle: { ...typography.brand, color: '#ffe3a4', fontSize: 27 },
  bookSubtitle: { ...typography.body, color: '#d3c6ad', fontSize: 12, letterSpacing: .7, marginTop: 2 },
  progress: { flexDirection: 'row', alignItems: 'center', padding: 4, paddingHorizontal: 8 },
  compactProgress: { flex: 1, justifyContent: 'center', padding: 4 },
  compactProgressText: { ...typography.label, color: '#fff0ca', fontSize: 15 },
  progressStep: { flexDirection: 'row', alignItems: 'center' },
  progressThread: { width: 17, height: 1, backgroundColor: '#615d59' },
  progressThreadReached: { backgroundColor: '#d4ad61' },
  progressBead: { width: 27, height: 27, alignItems: 'center', justifyContent: 'center',
    borderRadius: 14, backgroundColor: '#1a2c44', borderWidth: 1, borderColor: '#7f7b72' },
  progressReached: { backgroundColor: '#e9c273', borderColor: '#f6d995' },
  progressCurrent: { borderWidth: 2, borderColor: '#fff2cb', shadowColor: '#ffd98c', shadowOpacity: .35, shadowRadius: 7,
    shadowOffset: { width: 0, height: 0 } },
  progressNumber: { ...typography.label, color: '#d6cbb9', fontSize: 12, lineHeight: 18 },
  progressNumberReached: { color: '#4d371b' },
  storyBody: { flex: 1, minHeight: 0, paddingTop: 4 },
  bookSpread: { flex: 1, flexDirection: 'row', minHeight: 0, borderWidth: 1, borderColor: '#b99b63',
    borderRadius: 22, overflow: 'hidden', backgroundColor: '#fff7e6' },
  stage: { flex: 1, minWidth: 0, overflow: 'hidden' },
  stageFrame: { position: 'absolute', left: 10, top: 10, right: 10, bottom: 10,
    borderWidth: 1, borderColor: '#ead29970', borderRadius: 13 },
  sceneCaption: { position: 'absolute', left: 36, right: 36, top: 36, alignItems: 'center' },
  sceneEyebrow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  captionLine: { width: 25, height: 1, backgroundColor: '#e9d091aa' },
  sceneNumber: { ...typography.label, fontSize: 10, letterSpacing: 2.1, color: '#ffe7ad', textShadowColor: '#0c1830', textShadowRadius: 6 },
  sceneTitle: { ...typography.brand, color: '#fff2d1', fontSize: 38, lineHeight: 49,
    marginTop: 9, textAlign: 'center', textShadowColor: '#0c1830', textShadowRadius: 9, textShadowOffset: { width: 0, height: 2 } },
  captionStar: { color: '#ffe7ad', fontSize: 23, marginTop: 4 },
  readingPanel: { backgroundColor: '#fff7e6', borderLeftWidth: 1, borderColor: '#b69459', overflow: 'hidden' },
  pageFrame: { position: 'absolute', left: 12, top: 12, right: 12, bottom: 12,
    borderWidth: 1, borderColor: '#c6a36180', borderRadius: 12 },
  readingScroll: { flex: 1 }, readingContent: { flexGrow: 1, paddingBottom: 28 },
  readingHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 18 },
  chapterBadge: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: '#c6a367', borderRadius: 15, backgroundColor: '#f5e6c6' },
  headerRule: { height: 1, flex: 1, backgroundColor: '#cfb57e' },
  partLabel: { ...typography.label, fontSize: 10, letterSpacing: 2, color: '#806137', flexShrink: 1 },
  chapterTitle: { ...typography.brand, color: '#553b30', fontSize: 31, lineHeight: 41, marginBottom: 16 },
  panelTitle: { ...typography.brand, fontSize: 32, lineHeight: 44, color: '#553b30', marginBottom: 16 },
  storyText: { ...typography.body, color: '#574236' },
  divider: { marginVertical: 21 },
  prompt: { ...typography.heading, color: '#513d32', lineHeight: 30 },
  choiceHint: { ...typography.body, fontSize: 13, lineHeight: 22, color: '#796245', marginTop: 3, marginBottom: 14 },
  choices: { gap: 14 }, choice: { backgroundColor: '#fffaf0', borderColor: '#caaa68', borderRadius: 18,
    flexDirection: 'row', alignItems: 'center', gap: 11, padding: 10, minHeight: 82,
    shadowColor: '#795b30', shadowOpacity: .1, shadowOffset: { width: 0, height: 3 }, shadowRadius: 5 },
  blueChoice: { backgroundColor: '#f0f6f5', borderColor: '#8eafae' },
  simpleChoice: { paddingHorizontal: 12, gap: 0, minHeight: 64 },
  previewedChoice: { borderColor: '#97712d', backgroundColor: '#fff0bd', borderWidth: 3 },
  choicePicture: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: '#b9985640' },
  choiceWords: { flex: 1 }, choiceLabel: { ...typography.label, color: '#513d32', lineHeight: 29 },
  choiceArrow: { width: 26, height: 26, alignItems: 'center', justifyContent: 'center' },
  confirmHint: { ...typography.body, color: '#715529', fontSize: 13, lineHeight: 22 },
  action: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    paddingHorizontal: 18, paddingVertical: 13, borderRadius: 30, backgroundColor: '#f6cf74',
    borderColor: '#b88b36', minHeight: 62, marginTop: 14 },
  actionPaint: { borderRadius: 28, elevation: 0, shadowOpacity: 0 },
  simpleAction: { paddingHorizontal: 12 },
  actionLabel: { ...typography.label, fontSize: 20, lineHeight: 29, color: '#55351e', textAlign: 'center', flexShrink: 1 },
  secondary: { backgroundColor: '#125758', borderColor: '#8f9b79' }, secondaryLabel: { color: '#fff3d4' },
  helper: { ...typography.body, fontSize: 17, lineHeight: 27, color: '#715843' },
  textButton: { paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center', marginTop: 10 },
  textButtonLabel: { ...typography.label, fontSize: 17, lineHeight: 26, color: '#775731', textDecorationLine: 'underline' },
  message: { paddingVertical: 24, gap: 8 }, saveNote: { ...typography.body, fontSize: 13, color: '#715843', marginTop: 12 },
  error: { borderTopWidth: 1, borderColor: '#bd9781', marginTop: 18, paddingTop: 16 },
  endingTitle: { fontSize: 35, lineHeight: 46 },
  endingSeal: { alignItems: 'center', paddingTop: 14, paddingBottom: 2, marginTop: 8 },
  shortEndingSeal: { paddingTop: 4, marginTop: 0 },
  endingText: { ...typography.body, color: '#72522e', fontSize: 17, lineHeight: 27, textAlign: 'center', marginTop: 2 },
  endingRule: { width: '72%', marginTop: 16 },
  pageFolio: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 13, marginTop: 'auto', paddingTop: 25 },
  folioLine: { width: 28, height: 1, backgroundColor: '#c5a86e' },
  folioText: { ...typography.italic, color: '#846b44', fontSize: 13, lineHeight: 21 },
  modalBackdrop: { flex: 1, backgroundColor: '#0a1b29e8', paddingHorizontal: 20 },
  modalViewport: { flex: 1, minHeight: 0 },
  modalScroll: { flexGrow: 1, alignItems: 'center', justifyContent: 'center' },
  modalCard: { width: '100%', maxWidth: 470, flexShrink: 0, padding: 24, gap: 20,
    borderRadius: 30, backgroundColor: '#fff6e2', borderWidth: 2, borderColor: '#bfa36a' },
  wideModalCard: { maxWidth: 760, flexDirection: 'row', alignItems: 'center', gap: 28 },
  shortModalCard: { padding: 18, gap: 20 },
  modalCopy: { minWidth: 0 }, wideModalCopy: { flex: 1 },
  modalActions: { alignSelf: 'stretch', gap: 12, minWidth: 0 },
  wideModalActions: { flex: 1.15, alignSelf: 'center' },
  modalAction: { marginTop: 0, paddingHorizontal: 12 },
  pauseLink: { flexGrow: 1, flexShrink: 1, minWidth: 0 },
  modalTextButton: { marginTop: 0 },
  modalMoon: { fontSize: 36, lineHeight: 44, textAlign: 'center', color: '#a57836', marginBottom: 4 },
  modalTitle: { ...typography.heading, color: '#513b31', fontSize: 27, lineHeight: 38, textAlign: 'center' },
  modalText: { ...typography.body, color: '#715843', fontSize: 16, lineHeight: 25, textAlign: 'center', marginVertical: 8 },
  pauseLinks: { gap: 12, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
});

const inkStyles = StyleSheet.create({
  shell: { backgroundColor: inkPaint.paper },
  toolbar: { backgroundColor: 'transparent', paddingVertical: 2 },
  bookTitle: { ...typography.heading, color: inkPaint.indigo },
  chapterTitle: { ...typography.heading, color: inkPaint.pencil },
  chapterSummary: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  chapterMarks: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  chapterMark: { width: 12, height: 12, borderRadius: 6, borderWidth: 1, borderColor: inkPaint.border },
  chapterRead: { backgroundColor: inkPaint.accent, borderColor: inkPaint.accent },
  chapterCurrent: { borderWidth: 2, borderColor: inkPaint.accent, alignItems: 'center', justifyContent: 'center' },
  chapterCenter: { width: 4, height: 4, borderRadius: 2, backgroundColor: inkPaint.accent },
  endTitle: { ...typography.heading, color: inkPaint.indigo, fontSize: 28, lineHeight: 35 },
  compactEndTitle: { fontSize: 23, lineHeight: 31 },
  dewdropToolbar: { position: 'absolute', top: 0, left: 8, right: 8, zIndex: 1 },
  dewdropBannerSlot: { position: 'absolute', left: 12, right: 12, bottom: 10, alignItems: 'center' },
  dewdropBanner: { width: '94%', maxWidth: 760, minHeight: 56, paddingVertical: 5, paddingLeft: 15, paddingRight: 6,
    flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: inkPaint.paper, borderColor: '#998399' },
  dewdropBannerArtwork: { borderRadius: 23 },
  dewdropBannerText: { ...typography.heading, flex: 1, textAlign: 'center', color: inkPaint.pencil, fontSize: 28 },
  dewdropBannerTextShort: { fontSize: 22 },
  dewdropIcon: { width: 41, height: 41, borderRadius: 21, backgroundColor: inkPaint.indigo,
    alignItems: 'center', justifyContent: 'center' },
  confirmation: { position: 'absolute', bottom: 10, left: 10, flexDirection: 'row', alignItems: 'center',
    gap: 6, padding: 4, paddingRight: 10, backgroundColor: inkPaint.indigo, borderRadius: 24 },
  compactDialog: { paddingVertical: 12 },
  compactDialogActions: { gap: 8 },
  compactDialogButton: { minHeight: 46, paddingVertical: 6 },
  compactDialogTextButton: { minHeight: 44 },
  dock: { flexDirection: 'row', gap: 6, paddingHorizontal: 8, paddingBottom: 4, alignItems: 'stretch' },
  dockAction: { flex: 1, minHeight: 46, marginTop: 0, paddingHorizontal: 5, paddingVertical: 3 },
  toolbarButton: { minHeight: 46, minWidth: 48, backgroundColor: inkPaint.indigo, borderColor: inkPaint.border },
  action: { backgroundColor: inkPaint.indigo, borderColor: inkPaint.indigo },
  secondary: { backgroundColor: inkPaint.paper, borderColor: inkPaint.border },
  pencil: { color: inkPaint.pencil },
  light: { color: inkPaint.light },
  quiet: { color: inkPaint.quiet },
  thread: { backgroundColor: inkPaint.border },
  bead: { backgroundColor: inkPaint.indigo, borderColor: inkPaint.border, shadowOpacity: 0 },
  beadReached: { backgroundColor: inkPaint.selected, borderColor: inkPaint.light },
  badge: { backgroundColor: inkPaint.tint, borderColor: inkPaint.border },
  bookSpread: { backgroundColor: inkPaint.indigo, borderColor: inkPaint.border },
  paperPanel: { backgroundColor: 'transparent', borderColor: 'transparent' },
  readingPaper: { backgroundColor: 'transparent', borderColor: 'transparent' },
  readingArtwork: { top: -3, right: -5, bottom: -4, left: -4 },
  stageFrame: { borderColor: '#ede2d766' },
  panel: { backgroundColor: inkPaint.tint, borderColor: inkPaint.border },
  choice: { backgroundColor: inkPaint.light, borderColor: inkPaint.border, shadowOpacity: 0 },
  choiceArtwork: { borderRadius: 15 },
  promptSheet: { alignSelf: 'stretch' },
  promptArtwork: { left: -6, right: -6, bottom: 4 },
  compactPrompt: { lineHeight: 25, marginBottom: 6 },
  compactChoices: { gap: 6 },
  compactStory: { marginTop: 12 },
  compactPicture: { width: 36, height: 36, flexShrink: 0, borderRadius: 18, borderColor: inkPaint.border },
  compactChoice: { gap: 8, minHeight: 56, paddingHorizontal: 8, paddingVertical: 8 },
  compactChoiceLabel: { lineHeight: 24 },
  compactConfirmHint: { lineHeight: 17 },
  previewedChoice: { backgroundColor: inkPaint.selected, borderColor: inkPaint.focus, borderWidth: 3 },
});
