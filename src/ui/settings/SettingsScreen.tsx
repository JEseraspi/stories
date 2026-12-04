import { type ComponentRef, type ReactNode, useMemo, useRef, useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { settingsCopy as copy } from '@/content/locales/en/settings';
import { settingsAssets } from '@/content/settingsAssets';
import type { Settings } from '@/game/settings';
import { useSceneMeasurements } from '@/layout/useSceneMeasurements';
import { SettingsRoom } from '@/scenes/SettingsRoom';
import { useSceneActivity } from '@/scenes/useSceneActivity';
import { InkControlIcon } from '@/ui/art/InkControlIcon';
import { InkPlate } from '@/ui/art/InkPlate';
import { InkSprig } from '@/ui/art/InkSprig';
import { PaperArtwork } from '@/ui/art/PaperArtwork';
import { inkPaint } from '@/ui/art/inkPilot';
import { typography } from '@/ui/typography';

import { SettingsIcon, SettingsPanelFrame } from './SettingsArtwork';
import { SettingsButton, SettingsPressable, SettingsToggle, SettingsVolume } from './SettingsControls';

type Sheet = 'voice' | 'preview' | 'language' | 'gate' | 'grownups' | 'defaults' | null;
export type SettingsScreenProps = {
  settings: Settings; status: 'loading' | 'ready' | 'error'; saving: boolean; error: string | null;
  onUpdate: (patch: Partial<Omit<Settings, 'schemaVersion'>>) => void;
  onRetry: () => void; onRestoreDefaults: () => void; onBack: () => void;
  nickname: string; onSaveNickname: (nickname: string) => Promise<boolean>;
  musicControl?: ReactNode;
  active?: boolean;
  inkArt?: boolean;
};

/** Presentation only: the root provider owns preferences across routes/reflow. */
export function SettingsScreen({ settings, status, saving, error, onUpdate, onRetry,
  onRestoreDefaults, onBack, nickname, onSaveNickname, musicControl, active = true, inkArt = false }: SettingsScreenProps) {
  const { width, height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [sheet, setSheet] = useState<Sheet>(null);
  const [panel, setPanel] = useState({ width: 0, height: 0 });
  const [titleHeight, setTitleHeight] = useState(0);
  const [navigationHeight, setNavigationHeight] = useState(0);
  const [answer, setAnswer] = useState('');
  const [readingQuestion, setReadingQuestion] = useState(false);
  const [gateError, setGateError] = useState(false);
  const [draftName, setDraftName] = useState(nickname);
  const [nameStatus, setNameStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const compositionRef = useRef<ComponentRef<typeof View>>(null);
  const cardRef = useRef<ComponentRef<typeof View>>(null);
  const backRef = useRef<ComponentRef<typeof View>>(null);
  const measurementTargets = useMemo(() => [cardRef, backRef], []);
  const { motionEnabled } = useSceneActivity(active && sheet === null, settings.gentleMotion);
  const navigationTop = insets.top + (height - insets.top - insets.bottom < 780 ? 4 : 16);
  const availableCardHeight = Math.max(0, height - Math.max(navigationHeight, navigationTop + 56) - 4 - insets.bottom - 8);
  const short = availableCardHeight < 680;
  const compactPaper = inkArt && height - insets.top - insets.bottom < 320;
  const safeWidth = Math.max(1, width - insets.left - insets.right);
  const cardWidth = inkArt ? safeWidth * 0.56
    : Math.min(short ? 700 : 460, Math.max(0, safeWidth - (short ? 40 : 32)));
  const cardHeight = inkArt ? (height - insets.top - insets.bottom) * 0.94
    : Math.min(short ? 282 : 700, availableCardHeight);
  const paperScale = Math.min(cardWidth / 425, cardHeight / 360);
  const rowSize = Math.max(16, 25 * paperScale) * (settings.largerText ? 1.16 : 1);
  const scale = Math.min(460, cardWidth) / 408;
  const titleTop = 27 * scale;
  const bodyTop = Math.max(99 * scale, titleTop + titleHeight + 26 * scale);
  const artwork = settingsAssets.room;
  // Cover with the landscape composition while preserving the owl and proportions.
  const roomScale = Math.max(width / artwork.width, height / artwork.height);
  const roomWidth = artwork.width * roomScale;
  const roomHeight = artwork.height * roomScale;
  const roomLeft = Math.max(width - roomWidth, Math.min(0, width * 0.78 - roomWidth * artwork.owl.x));
  const roomTop = Math.max(height - roomHeight, Math.min(0, height * 0.66 - roomHeight * artwork.owl.y));
  const measurementRevision = JSON.stringify([width, height, fontScale, navigationHeight, panel, insets,
    settings.largerText, status, Boolean(error), titleHeight]);
  const protectedAreas = useSceneMeasurements(compositionRef, measurementTargets, measurementRevision)
    ?? [{ x: 0, y: 0, width, height }];
  const textSize = settings.largerText ? 23 : short ? 18 : Math.max(18, 22 * scale);
  const close = () => {
    setSheet(inkArt && (sheet === 'language' || sheet === 'voice' || sheet === 'preview') ? 'grownups' : null); setAnswer(''); setGateError(false); setReadingQuestion(false); };
  const openGrownups = () => { setDraftName(nickname); setNameStatus('idle'); setSheet('grownups'); };
  const update = (patch: Partial<Omit<Settings, 'schemaVersion'>>) => onUpdate(patch);
  const title = sheet === 'voice' || sheet === 'preview' ? copy.voice : sheet === 'language' ? copy.language
    : sheet === 'defaults' ? 'Restore settings?' : copy.grownups;

  return <View testID="settings-page" style={[styles.root, { height }]}>
    <View ref={compositionRef} collapsable={false} testID="settings-composition" style={styles.composition}
      accessibilityElementsHidden={sheet !== null} aria-hidden={sheet !== null} importantForAccessibility={sheet ? 'no-hide-descendants' : 'auto'}>
        {inkArt ? <InkPlate scene="settings" motionEnabled={motionEnabled} /> : <SettingsRoom width={width} height={height} artwork={artwork}
          transform={{ x: roomLeft, y: roomTop, scale: roomScale }} motionEnabled={motionEnabled} protectedAreas={protectedAreas} />}
        <View testID="settings-navigation" style={[styles.navigation, {
          paddingTop: navigationTop, paddingLeft: insets.left + (inkArt ? 12 : 20), paddingRight: insets.right + (inkArt ? 12 : 20),
          ...(inkArt ? { position: 'absolute', left: 0, top: 0, width: width - cardWidth - 14, zIndex: 1 } : {}),
        }]} onLayout={({ nativeEvent: { layout } }) => setNavigationHeight(layout.height)}>
          <View ref={backRef} collapsable={false} style={styles.backBounds}>
            <SettingsPressable accessibilityRole="button" accessibilityLabel={copy.back} onPress={onBack} focusStyle={inkArt ? styles.inkFocus : styles.focus}
              style={({ pressed }) => [styles.backTarget, pressed && styles.pressed]}>
              <View style={[styles.backPill, inkArt && styles.inkBack]}><SettingsIcon name="back" size={20} color={inkArt ? inkPaint.pencil : "#fff6e0"} />
                <Text style={[styles.backText, inkArt && styles.inkText]}>{inkArt ? copy.title.toUpperCase() : copy.back}</Text></View>
            </SettingsPressable>
          </View>
          {sheet === null && musicControl && <View testID="settings-music-dock">{musicControl}</View>}
        </View>
        {inkArt && status === 'ready' && <View style={[styles.grownupsDock, { left: insets.left + 12, bottom: insets.bottom + 8 }]}>
          <SettingsButton inkArt compact largerText={settings.largerText} label={copy.grownups} onPress={() => setSheet('gate')} />
        </View>}
        <View ref={cardRef} collapsable={false} testID="settings-card" style={[styles.card, { width: cardWidth, height: cardHeight,
          alignSelf: 'flex-start', marginLeft: short ? insets.left + 20 : Math.max(insets.left + 24, width * 0.07),
          marginTop: 4,
        }, short && styles.horizontalCard, inkArt && [styles.inkCard, {
          alignSelf: 'flex-end', marginLeft: 0, marginRight: insets.right + 8,
          marginTop: insets.top + Math.max(4, (height - insets.top - insets.bottom - cardHeight) / 2),
        }]]}
          onLayout={({ nativeEvent: { layout } }) => setPanel(current => current.width === layout.width && current.height === layout.height
            ? current : { width: layout.width, height: layout.height })}>
          {inkArt && <PaperArtwork variant="scroll" />}
          {!short && !inkArt && <SettingsPanelFrame width={panel.width} height={panel.height} bodyTop={bodyTop} />}
          <View style={[styles.cardContent, {
            paddingTop: inkArt ? cardHeight * 0.125 : short ? 6 : bodyTop + 12,
            paddingBottom: inkArt ? cardHeight * 0.1 : short ? 6 : Math.max(32, 36 * scale),
            paddingHorizontal: inkArt ? cardWidth * 0.105 : short ? 18 : Math.max(24, 30 * scale),
          }]}>
          {inkArt ? <View style={styles.inkTitleRow}>
            <InkSprig size={34 * paperScale} />
            <Text accessibilityRole="header" style={[styles.inkTitle, { fontSize: 44 * paperScale, lineHeight: 54 * paperScale }]}>{copy.title}</Text>
            <InkSprig size={34 * paperScale} />
          </View> : <Text accessibilityRole="header" onLayout={({ nativeEvent: { layout } }) => setTitleHeight(layout.height)}
            style={[styles.title, { top: titleTop, fontSize: short ? 29 : Math.max(29, 36 * scale) },
              short && styles.horizontalTitle]}>{copy.title}</Text>}
          <ScrollView testID="settings-panel-scroll" style={styles.panelScroll} contentContainerStyle={[styles.panelContent, inkArt && styles.paperBody, compactPaper && styles.compactPanelContent]}
            bounces={false} showsVerticalScrollIndicator={false}>
          {status !== 'ready' ? <View style={styles.recovery}>
            <Text accessibilityRole={status === 'error' ? 'alert' : 'text'} style={styles.message}>{status === 'error' ? copy.loadError : copy.loading}</Text>
            {status === 'error' && <SettingsButton inkArt={inkArt} largerText={inkArt && settings.largerText} label={copy.retry} onPress={onRetry} />}
          </View> : inkArt ? <View style={styles.inkRows}>
            <SettingsToggle inkArt fontSize={rowSize} label="Sound" value={!settings.muted}
              onChange={sound => update({ muted: !sound })}>
              <InkControlIcon name={settings.muted ? 'mute' : 'sound'} color={inkPaint.indigo} filled size={rowSize * 1.45} />
            </SettingsToggle>
            <SettingsToggle inkArt fontSize={rowSize} label={copy.gentleMotion} value={settings.gentleMotion}
              onChange={gentleMotion => update({ gentleMotion })}>
              <InkControlIcon name="play" size={rowSize * 1.45} filled color={inkPaint.indigo} />
            </SettingsToggle>
            <SettingsToggle inkArt lastRow fontSize={rowSize} label="Larger text" value={settings.largerText}
              onChange={largerText => update({ largerText })}>
              <Text accessible={false} style={[styles.letterIcon, { fontSize: rowSize }]}>Aa</Text>
            </SettingsToggle>
          </View> : <View testID="settings-control-groups" style={[styles.sections, short && styles.horizontalSections]}>
            <View testID="settings-sound-column" style={[styles.sections, short && styles.horizontalColumn]}>
            <View>
              <View style={styles.labelRow}><SettingsIcon name="voice" size={25} {...(inkArt ? { color: inkPaint.accent } : {})} /><Text style={[styles.label, { fontSize: textSize }]}>{copy.voice}</Text></View>
              <View style={[styles.voiceRow, short && styles.horizontalVoiceRow]}>
                <SettingsPressable accessibilityRole="button" accessibilityLabel={`${copy.voice}: ${copy.warmVoice}`} onPress={() => setSheet('voice')} focusStyle={inkArt ? styles.inkFocus : styles.focus}
                  style={({ pressed }) => [styles.select, inkArt && styles.inkSelect, styles.voiceSelect, short && styles.horizontalVoiceSelect, pressed && styles.pressed]}>
                  {!short && <SettingsIcon name="voice" size={32} color={inkArt ? inkPaint.accent : "#ae7428"} />}
                  <Text style={[styles.selectText, inkArt && styles.inkText, { fontSize: settings.largerText ? 20 : short ? 17 : Math.max(15, 19 * scale) }]}>{copy.warmVoice}</Text>
                  <SettingsIcon name="chevron" size={17} {...(inkArt ? { color: inkPaint.accent } : {})} />
                </SettingsPressable>
                <SettingsPressable accessibilityRole="button" accessibilityLabel="Preview voice" onPress={() => setSheet('preview')} focusStyle={inkArt ? styles.inkFocus : styles.focus}
                  style={({ pressed }) => [styles.previewTarget, short && styles.horizontalPreview, pressed && styles.pressed]}>
                  <View style={[styles.previewCircle, inkArt && styles.inkPreviewOuter]}><View style={[styles.previewInner, inkArt && styles.inkPreviewInner]}><SettingsIcon name="play" size={25} color={inkArt ? inkPaint.light : "#fff7b9"} /></View></View>
                  {!short && <Text style={styles.previewText}>{copy.preview}</Text>}
                </SettingsPressable>
              </View>
            </View>
            <View>
              <View style={styles.labelRow}><SettingsIcon name="volume" size={25} {...(inkArt ? { color: inkPaint.accent } : {})} /><Text style={[styles.label, { fontSize: textSize }]}>{copy.volume}</Text></View>
              <SettingsVolume inkArt={inkArt} compact label={copy.volume} value={settings.volume} onChange={volume => update({ volume })} />
            </View>
            </View>
            <View testID="settings-preferences-column" style={[styles.sections, short && styles.horizontalColumn]}>
            <View style={short && styles.horizontalLanguage}>
              <View style={styles.labelRow}><SettingsIcon name="language" size={25} {...(inkArt ? { color: inkPaint.accent } : {})} /><Text style={[styles.label, { fontSize: textSize }]}>{copy.language}</Text></View>
              <SettingsPressable accessibilityRole="button" accessibilityLabel={`${copy.language}: ${copy.english}`} onPress={() => setSheet('language')} focusStyle={inkArt ? styles.inkFocus : styles.focus}
                style={({ pressed }) => [styles.select, inkArt && styles.inkSelect, styles.languageSelect, short && styles.horizontalLanguageSelect, pressed && styles.pressed]}>
                <Text style={[styles.selectText, inkArt && styles.inkText, inkArt && settings.largerText && { fontSize: 20 }]}>{copy.english}</Text><SettingsIcon name="chevron" size={17} {...(inkArt ? { color: inkPaint.accent } : {})} />
              </SettingsPressable>
            </View>
            <SettingsToggle inkArt={inkArt} largerText={inkArt && settings.largerText} label={copy.gentleMotion} value={settings.gentleMotion} onChange={gentleMotion => update({ gentleMotion })}>
              <SettingsIcon name="leaf" size={29} color={inkArt ? inkPaint.accent : "#747b2b"} />
            </SettingsToggle>
            <SettingsPressable accessibilityRole="button" accessibilityLabel={copy.grownups} onPress={() => setSheet('gate')} focusStyle={inkArt ? styles.inkFocus : styles.focus}
              style={({ pressed }) => [styles.grownups, inkArt && styles.inkSelect, pressed && styles.pressed]}>
              <SettingsIcon name="grownups" size={28} {...(inkArt ? { color: inkPaint.accent } : {})} /><Text style={[styles.label, styles.grownupsLabel, { fontSize: textSize }]}>{copy.grownups}</Text>
              <View style={styles.rightChevron}><SettingsIcon name="chevron" size={20} {...(inkArt ? { color: inkPaint.accent } : {})} /></View>
            </SettingsPressable>
            </View>
          </View>}
          {error && status === 'ready' && <View style={styles.saveError}>
            <Text accessibilityRole="alert" style={styles.smallText}>{copy.saveError}</Text><SettingsButton inkArt={inkArt} largerText={inkArt && settings.largerText} label={copy.retry} onPress={onRetry} />
          </View>}
          </ScrollView>
          </View>
        </View>
    </View>
    <Modal visible={sheet !== null} transparent animationType="none" onRequestClose={close} statusBarTranslucent
      supportedOrientations={['landscape-left', 'landscape-right']}>
      <View style={[styles.backdrop, { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 20,
        paddingLeft: insets.left + 20, paddingRight: insets.right + 20 }]}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.modalScroll}>
          <View accessibilityViewIsModal style={[styles.sheet, inkArt && styles.inkCard]}>
            {inkArt && <PaperArtwork />}
            <Text accessibilityRole="header" style={styles.sheetTitle}>{title}</Text>
            {(sheet === 'voice' || sheet === 'preview') && <>
              <SettingsButton inkArt={inkArt} largerText={inkArt && settings.largerText} label={copy.warmVoice} selected onPress={close}><View style={styles.labelRow}>
                <SettingsIcon name="check" size={22} {...(inkArt ? { color: inkPaint.accent } : {})} /><Text style={styles.message}>{copy.warmVoice}</Text>
              </View></SettingsButton>
              <Text style={styles.message}>{sheet === 'preview' ? copy.previewUnavailable : copy.voiceInfo}</Text>
            </>}
            {sheet === 'language' && <><SettingsButton inkArt={inkArt} largerText={inkArt && settings.largerText} label={copy.english} selected onPress={close} /><Text style={styles.message}>{copy.languageInfo}</Text></>}
            {sheet === 'gate' && <>
              <Text style={styles.message}>{readingQuestion ? 'Which word names the light in the night sky?' : 'To open grown-up settings, type the word MOON.'}</Text>
              {readingQuestion ? <View style={styles.options}>{['Moon', 'Tree', 'Sea'].map(word => <SettingsButton inkArt={inkArt} largerText={inkArt && settings.largerText} key={word} label={word}
                onPress={() => word === 'Moon' ? openGrownups() : setGateError(true)} />)}</View> : <>
                <TextInput accessibilityLabel="Grown-up reading check" value={answer} onChangeText={value => { setAnswer(value); setGateError(false); }}
                  autoCapitalize="characters" autoCorrect={false} maxLength={20} style={[styles.input, inkArt && styles.inkInput]}
                  onSubmitEditing={() => answer.trim().toUpperCase() === 'MOON' ? openGrownups() : setGateError(true)} />
                <SettingsButton inkArt={inkArt} largerText={inkArt && settings.largerText} label="Open grown-up settings" onPress={() => answer.trim().toUpperCase() === 'MOON' ? openGrownups() : setGateError(true)} />
                <SettingsButton inkArt={inkArt} largerText={inkArt && settings.largerText} label="Use a reading question instead" onPress={() => { setReadingQuestion(true); setGateError(false); }} />
              </>}
              {gateError && <Text accessibilityRole="alert" style={styles.smallText}>Please read the question and try again.</Text>}
            </>}
            {sheet === 'grownups' && <>
              <Text accessibilityRole="header" style={styles.subheading}>Your explorer</Text>
              <Text style={styles.message}>Name or nickname</Text>
              <TextInput accessibilityLabel="Name or nickname" value={draftName} onChangeText={value => { setDraftName(value); setNameStatus('idle'); }}
                autoCorrect={false} style={[styles.input, inkArt && styles.inkInput]} editable={nameStatus !== 'saving'} />
              <SettingsButton inkArt={inkArt} largerText={inkArt && settings.largerText} label={nameStatus === 'saving' ? 'Saving name…' : 'Save name'} disabled={nameStatus === 'saving'} onPress={() => {
                setNameStatus('saving'); void onSaveNickname(draftName).then(ok => setNameStatus(ok ? 'saved' : 'error'), () => setNameStatus('error'));
              }} />
              {nameStatus === 'error' && <Text accessibilityRole="alert" style={styles.smallText}>Use 1–24 letters or characters. If the name looks right, try saving again.</Text>}
              {nameStatus === 'saved' && <Text accessibilityRole="status" style={styles.smallText}>Name saved.</Text>}
              {inkArt && <>
                <SettingsButton inkArt label={`${copy.voice}: ${copy.warmVoice}`} onPress={() => setSheet('voice')} />
                <SettingsButton inkArt label="Preview voice" onPress={() => setSheet('preview')} />
                <SettingsButton inkArt label={`${copy.language}: ${copy.english}`} onPress={() => setSheet('language')} />
              </>}
              <Text accessibilityRole="header" style={styles.subheading}>Sound</Text>
              <SettingsToggle inkArt={inkArt} largerText={inkArt && settings.largerText} label="Mute all sound" value={settings.muted} onChange={muted => update({ muted })} />
              <Text style={styles.message}>Narration</Text><SettingsVolume inkArt={inkArt} label="Narration volume" value={settings.volume} onChange={volume => update({ volume })} />
              <Text style={styles.message}>Music</Text><SettingsVolume inkArt={inkArt} label="Music volume" value={settings.musicVolume} onChange={musicVolume => update({ musicVolume })} />
              <Text style={styles.message}>Sound effects</Text><SettingsVolume inkArt={inkArt} label="Sound effects volume" value={settings.effectsVolume} onChange={effectsVolume => update({ effectsVolume })} />
              <Text accessibilityRole="header" style={styles.subheading}>Reading support</Text>
              <View style={styles.options}>{(['read-to-me', 'read-together'] as const).map(mode => <SettingsButton inkArt={inkArt} largerText={inkArt && settings.largerText} key={mode}
                label={mode === 'read-to-me' ? 'Read to me' : 'Read together'} selected={settings.readingMode === mode} onPress={() => update({ readingMode: mode })} />)}</View>
              <SettingsToggle inkArt={inkArt} largerText={inkArt && settings.largerText} label="Captions" value={settings.captions} onChange={captions => update({ captions })} />
              <SettingsToggle inkArt={inkArt} largerText={inkArt && settings.largerText} label="Spoken choice help" value={settings.spokenChoices} onChange={spokenChoices => update({ spokenChoices })} />
              <SettingsToggle inkArt={inkArt} largerText={inkArt && settings.largerText} label="Larger text" value={settings.largerText} onChange={largerText => update({ largerText })} />
              <Text accessibilityRole="header" style={styles.subheading}>Bedtime reminder</Text>
              <View style={styles.options}>{([0, 5, 10, 15] as const).map(minutes => <SettingsButton inkArt={inkArt} largerText={inkArt && settings.largerText} key={minutes}
                label={minutes === 0 ? 'Off' : `${minutes} minutes`} selected={settings.bedtimeMinutes === minutes} onPress={() => update({ bedtimeMinutes: minutes })} />)}</View>
              <Text style={styles.smallText}>The reminder will be used during story time.</Text>
              <Text accessibilityRole="header" style={styles.subheading}>Settings</Text>
              <Text style={styles.smallText}>{error ? copy.saveError : saving ? 'Saving your changes…' : 'Your settings save automatically.'}</Text>
              {error && <SettingsButton inkArt={inkArt} largerText={inkArt && settings.largerText} label={copy.retry} onPress={onRetry} />}
              <SettingsButton inkArt={inkArt} largerText={inkArt && settings.largerText} label="Restore default settings" onPress={() => setSheet('defaults')} />
            </>}
            {sheet === 'defaults' && <><Text style={styles.message}>Restore sound, reading, motion, and reminder settings to their defaults? Your name and story progress will be kept.</Text>
              <SettingsButton inkArt={inkArt} largerText={inkArt && settings.largerText} label="Restore defaults" onPress={() => { onRestoreDefaults(); setSheet('grownups'); }} />
              <SettingsButton inkArt={inkArt} largerText={inkArt && settings.largerText} label={copy.cancel} onPress={() => setSheet('grownups')} /></>}
            <SettingsButton inkArt={inkArt} largerText={inkArt && settings.largerText} label={sheet === 'gate' ? copy.cancel : copy.done} onPress={close} />
          </View>
        </ScrollView>
      </View>
    </Modal>
  </View>;
}

const styles = StyleSheet.create({
  grownupsDock: { position: 'absolute' },
  paperBody: { flexGrow: 1 },
  inkRows: { flexGrow: 1 },
  letterIcon: { ...typography.heading, fontSize: 17, color: inkPaint.indigo },
  root: { flex: 1, minHeight: 0, maxHeight: '100%', overflow: 'hidden', backgroundColor: '#11182b' },
  composition: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  card: { flexShrink: 0 },
  cardContent: { flex: 1, minHeight: 0 },
  panelScroll: { flex: 1, minHeight: 0, marginHorizontal: -6 },
  panelContent: { padding: 6 },
  compactPanelContent: { paddingVertical: 3 },
  navigation: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  horizontalCard: { backgroundColor: '#fff1d8', borderColor: '#d5a660', borderWidth: 2, borderRadius: 26,
    boxShadow: '0px 5px 18px #170d1555' },
  title: { ...typography.heading, color: inkPaint.pencil, textAlign: 'center', position: 'absolute', left: 20, right: 20 },
  inkInput: { backgroundColor: inkPaint.light, borderColor: inkPaint.border, color: inkPaint.pencil },
  inkText: { color: inkPaint.pencil },
  inkSelect: { backgroundColor: inkPaint.light, borderColor: inkPaint.border },
  inkFocus: { outlineColor: inkPaint.focus, outlineWidth: 3, outlineOffset: 2 },
  inkBack: { borderColor: inkPaint.border, backgroundColor: inkPaint.light },
  inkPreviewOuter: { borderColor: inkPaint.border, backgroundColor: inkPaint.light },
  inkPreviewInner: { borderColor: inkPaint.indigo, backgroundColor: inkPaint.indigo, boxShadow: 'none' },
  inkCard: { backgroundColor: 'transparent', borderColor: 'transparent', borderWidth: 0, boxShadow: 'none' },
  inkTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, flexShrink: 0 },
  inkTitle: { ...typography.heading, color: inkPaint.pencil, fontSize: 28, lineHeight: 35, textAlign: 'center', flexShrink: 1 },
  horizontalTitle: { position: 'relative', top: 0, left: 0, right: 0, marginBottom: 4, lineHeight: 35, flexShrink: 0 },
  horizontalSections: { flexDirection: 'row', gap: 20, alignItems: 'flex-start' },
  horizontalColumn: { flex: 1, minWidth: 0, gap: 4 },
  horizontalVoiceRow: { gap: 8, flexWrap: 'nowrap' },
  horizontalVoiceSelect: { flexBasis: 0, paddingHorizontal: 8, gap: 8 },
  horizontalPreview: { minHeight: 56 },
  horizontalLanguage: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  horizontalLanguageSelect: { marginLeft: 0, marginTop: 0, minHeight: 56, flexBasis: 90, flexGrow: 1 },
  sections: { gap: 24 }, labelRow: { flexDirection: 'row', alignItems: 'center', gap: 11, minHeight: 30 },
  label: { ...typography.body, color: '#352015', flexShrink: 1, minWidth: 0 }, voiceRow: { flexDirection: 'row', flexWrap: 'wrap',
    alignItems: 'center', justifyContent: 'flex-end', gap: 14, marginTop: 5 },
  select: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#ffebca', borderWidth: 1, borderColor: '#e4be8a', borderRadius: 16,
    paddingHorizontal: 12, minHeight: 56 }, voiceSelect: { flexGrow: 1, flexShrink: 1, flexBasis: 200, minWidth: 0 },
  selectText: { ...typography.body, color: '#713d22', fontSize: 17, flex: 1 }, languageSelect: { marginLeft: 35, minHeight: 44, marginTop: 5, borderRadius: 14 },
  previewTarget: { minWidth: 56, minHeight: 70, alignItems: 'center', gap: 2, borderRadius: 32 },
  previewCircle: { width: 56, height: 56, borderRadius: 28, padding: 3, borderWidth: 1.5, borderColor: '#aa661b', backgroundColor: '#fff9dd' },
  previewInner: { flex: 1, borderRadius: 26, backgroundColor: '#ad650e', borderColor: '#f5c768', borderWidth: 2, alignItems: 'center', justifyContent: 'center',
    boxShadow: 'inset 0px 3px 6px #ffc753' },
  previewText: { ...typography.body, color: '#713d22', fontSize: 14 },
  grownups: { minHeight: 56, flexDirection: 'row', gap: 12, alignItems: 'center', borderRadius: 26, paddingHorizontal: 8,
    borderColor: '#efd8b5', borderWidth: 1, backgroundColor: '#ffebce88' }, grownupsLabel: { flex: 1 }, rightChevron: { transform: [{ rotate: '-90deg' }] },
  backTarget: { minWidth: 95, minHeight: 56, alignSelf: 'flex-start', justifyContent: 'center', borderRadius: 30 },
  backBounds: { alignSelf: 'flex-start' },
  backPill: { minHeight: 38, borderRadius: 25, borderWidth: 2, borderColor: '#ead39a', flexDirection: 'row', gap: 6,
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: 9, backgroundColor: '#20233bdd' },
  backText: { ...typography.label, fontSize: 18, color: '#fff8e5' }, pressed: { opacity: 0.8 },
  focus: { outlineColor: '#b07425', outlineWidth: 3, outlineOffset: 3 }, recovery: { minHeight: 280, justifyContent: 'center', gap: 24 },
  saveError: { gap: 10, marginTop: 18 }, backdrop: { flex: 1, backgroundColor: '#071024d9' },
  modalScroll: { flexGrow: 1, alignItems: 'center', justifyContent: 'center' },
  sheet: { width: '100%', maxWidth: 480, borderRadius: 30, borderWidth: 2, borderColor: '#d6a35a', padding: 25, gap: 16, backgroundColor: '#fff3db' },
  sheetTitle: { ...typography.heading, fontSize: 29, textAlign: 'center', color: inkPaint.pencil, marginBottom: 6 },
  subheading: { ...typography.heading, fontSize: 22, color: inkPaint.pencil, marginTop: 14 },
  message: { ...typography.body, fontSize: 18, lineHeight: 27, color: inkPaint.pencil },
  smallText: { ...typography.body, fontSize: 16, lineHeight: 24, color: inkPaint.pencil },
  input: { ...typography.body, minHeight: 56, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 15,
    backgroundColor: '#fffcf2', borderWidth: 1, borderColor: '#a77b42', fontSize: 20, color: inkPaint.pencil },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
});
