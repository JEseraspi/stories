import { type ComponentRef, type ReactNode, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput,
  useWindowDimensions, View, type LayoutRectangle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, Ellipse, RadialGradient, Stop, Path } from 'react-native-svg';

import { nameCopy } from '@/content/locales/en/name';
import { validateNickname } from '@/game/profile';
import { useSceneMeasurements } from '@/layout/useSceneMeasurements';
import { NameScene } from '@/scenes/NameScene';
import { useSceneActivity } from '@/scenes/useSceneActivity';
import { PageMusicDock } from '@/ui/audio/PageMusicDock';
import { InkSprig } from '@/ui/art/InkSprig';
import { InkPlate } from '@/ui/art/InkPlate';
import { PaperArtwork } from '@/ui/art/PaperArtwork';
import { inkPaint } from '@/ui/art/inkPilot';
import { BrandLogo } from '@/ui/branding/BrandLogo';
import { HomeButton } from '@/ui/home/HomeButton';
import { largerTextMultiplier, typography } from '@/ui/typography';

import { NameInput } from './NameInput';

export type NameScreenProps = {
  active?: boolean;
  gentleMotion?: boolean;
  largerText?: boolean;
  inkArt?: boolean;
  saving?: boolean;
  saveError?: string | null;
  musicControl?: ReactNode;
  onSubmit: (nickname: string) => Promise<boolean>;
};

/** Native form owns draft text; the root profile coordinator owns persistence. */
export function NameScreen({ active = true, gentleMotion = true, largerText = false, inkArt = false, saving = false,
  saveError = null, musicControl, onSubmit }: NameScreenProps) {
  const { width, height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState('');
  const [submitAttempts, setSubmitAttempts] = useState(0);
  const [localSaveFailed, setLocalSaveFailed] = useState(false);
  const [localSaving, setLocalSaving] = useState(false);
  const feedbackId = useId();
  const brandShadowId = `name-brand-shadow-${feedbackId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const [sceneSize, setSceneSize] = useState({ width, height });
  const [brandBottom, setBrandBottom] = useState(208);
  const [brandRect, setBrandRect] = useState<LayoutRectangle | null>(null);
  const [availableHeight, setAvailableHeight] = useState(height);
  const [formRegionRect, setFormRegionRect] = useState<LayoutRectangle | null>(null);
  const [formRect, setFormRect] = useState<LayoutRectangle | null>(null);
  const [actionRect, setActionRect] = useState<LayoutRectangle | null>(null);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const sceneRef = useRef<ComponentRef<typeof View>>(null);
  const brandRef = useRef<ComponentRef<typeof View>>(null);
  const formRegionRef = useRef<ComponentRef<typeof View>>(null);
  const measurementTargets = useMemo(() => [brandRef, formRegionRef], []);
  const inFlight = useRef(false);
  const mounted = useRef(true);
  const short = height - insets.top - insets.bottom < 560;
  const textScale = largerText ? largerTextMultiplier : 1;
  const logoWidth = short ? 180 : 300;
  const compactInk = inkArt && short;
  const busy = saving || localSaving;
  const { motionEnabled } = useSceneActivity(active, gentleMotion);
  const layoutRevision = `${width}:${height}:${fontScale}:${largerText}:${availableHeight}:${insets.top}:${insets.bottom}:${insets.left}:${insets.right}`;
  const submissionAnchor = formRegionRect && formRect && actionRect ? {
    x: formRegionRect.x + formRect.x + actionRect.x + actionRect.width / 2,
    y: formRegionRect.y + formRect.y + actionRect.y,
  } : undefined;
  const validation = validateNickname(draft);
  const validationError = submitAttempts > 0 && !validation.ok
    ? validation.reason === 'empty' ? nameCopy.empty
      : validation.reason === 'too-long' ? nameCopy.tooLong : nameCopy.invalid
    : null;
  const saveFailed = localSaveFailed || !!saveError;
  const error = validationError ?? (!busy && saveFailed ? nameCopy.saveFailed : null);
  const measurementRevision = `${layoutRevision}:${sceneSize.width}:${sceneSize.height}:${brandRect?.width}:${brandRect?.height}:${formRegionRect?.width}:${formRegionRect?.height}:${error}:${busy}`;
  const measuredAreas = useSceneMeasurements(sceneRef, measurementTargets, measurementRevision);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  useEffect(() => {
    // iOS does not announce Android live regions, including when Done leaves
    // the field focused. A new attempt should also repeat unchanged guidance.
    if (Platform.OS === 'ios' && active && error) AccessibilityInfo.announceForAccessibility(error);
  }, [active, error, submitAttempts]);

  async function submit() {
    if (inFlight.current || saving || !active) return;
    const result = validateNickname(draft);
    setSubmitAttempts(attempts => attempts + 1);
    if (!result.ok) {
      input.current?.focus();
      return;
    }
    inFlight.current = true;
    setLocalSaveFailed(false);
    setLocalSaving(true);
    try {
      const saved = await onSubmit(result.nickname);
      if (!saved && mounted.current) setLocalSaveFailed(true);
    } catch {
      if (mounted.current) setLocalSaveFailed(true);
    } finally {
      inFlight.current = false;
      if (mounted.current) setLocalSaving(false);
    }
  }

  return (
    <KeyboardAvoidingView testID="name-layout-root" style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      onLayout={event => setAvailableHeight(event.nativeEvent.layout.height)}>
      <ScrollView testID="name-scroll-content" bounces={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
        contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View testID="name-composition" ref={sceneRef} collapsable={false} style={[styles.composition, {
          minHeight: inkArt ? availableHeight : Math.max(availableHeight, 400),
          flexDirection: 'row',
        }]}
          onLayout={event => {
            const next = event.nativeEvent.layout;
            setSceneSize(current => current.width === next.width && current.height === next.height
              ? current : { width: next.width, height: next.height });
          }}>
          {inkArt ? <InkPlate scene="opening" motionEnabled={motionEnabled} /> : <NameScene width={sceneSize.width} height={sceneSize.height}
            bottomInset={insets.bottom + 22}
            motionEnabled={motionEnabled} submitting={busy} sceneryTop={brandBottom + 12}
            {...(measuredAreas?.[0] ? { protectedBrand: measuredAreas[0] } : {})}
            protectedForm={measuredAreas?.[1] ?? { x: 0, y: 0, width: sceneSize.width, height: sceneSize.height }}
            {...(submissionAnchor ? { submissionAnchor } : {})} />}
          <View style={[styles.welcome, {
            paddingTop: insets.top + 14,
            paddingLeft: insets.left + 24,
            paddingRight: 18,
            ...(compactInk ? { width: '47%' } : {}),
          }]}>
            {!inkArt && <View ref={brandRef} collapsable={false} style={[styles.brand, { maxWidth: logoWidth }]} onLayout={event => {
              const { y, height: brandHeight } = event.nativeEvent.layout;
              setBrandBottom(y + brandHeight);
              setBrandRect(event.nativeEvent.layout);
            }}>
              <View pointerEvents="none" accessible={false} accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants" style={styles.brandShadow}>
                <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none"
                  accessible={false} focusable={false} aria-hidden>
                  <Defs>
                    <RadialGradient id={brandShadowId} cx="50%" cy="50%" rx="50%" ry="50%">
                      <Stop offset="0%" stopColor="#050916" stopOpacity={0.58} />
                      <Stop offset="45%" stopColor="#050916" stopOpacity={0.42} />
                      <Stop offset="75%" stopColor="#050916" stopOpacity={0.18} />
                      <Stop offset="100%" stopColor="#050916" stopOpacity={0} />
                    </RadialGradient>
                  </Defs>
                  <Ellipse cx="50" cy="50" rx="50" ry="50" fill={`url(#${brandShadowId})`} />
                </Svg>
              </View>
              <BrandLogo compact maxWidth={logoWidth} inkArt={inkArt} />
            </View>}
            <View style={[styles.scenicSpace, compactInk && styles.inkScenicSpace]} />
          </View>
          <View ref={formRegionRef} collapsable={false} onLayout={event => setFormRegionRect(event.nativeEvent.layout)}
            style={[styles.formRegion, {
            paddingLeft: compactInk ? 6 : 20,
            paddingRight: insets.right + (compactInk ? 10 : 20),
            ...(compactInk ? { width: '53%' } : {}),
            paddingTop: insets.top + (compactInk ? 4 : 20),
            paddingBottom: insets.bottom + (compactInk ? 8 : musicControl ? 64 : 24),
          }]}>
            <View style={[styles.form, inkArt && styles.inkForm]} onLayout={event => setFormRect(event.nativeEvent.layout)}>
              {inkArt && <PaperArtwork />}
              <Text accessibilityRole="header" accessibilityLabel={inkArt ? nameCopy.title : undefined} style={[inkArt ? styles.inkHeading : styles.heading, inkArt && !compactInk && styles.inkWideHeading, largerText && { fontSize: 27 * textScale, lineHeight: 38 * textScale }]}>{inkArt ? 'Moonlit\nTales' : nameCopy.heading}</Text>
              {inkArt ? <View pointerEvents="none" style={styles.inkOrnament}>
                <View style={styles.mirroredSprig}><InkSprig size={compactInk ? 44 : 65} /></View>
                <Svg accessible={false} aria-hidden width={compactInk ? 72 : 100} height={22} viewBox="0 0 100 24">
                  <Path fill={inkPaint.accent} d="M4 5Q30 24 66 1Q54 23 32 22Q14 22 4 5Z" />
                  <Path fill="#e7a334" d="M84 3l3 7 8 1-6 5 2 7-7-4-7 4 2-7-6-5 8-1Z" />
                </Svg>
                <InkSprig size={compactInk ? 44 : 65} />
              </View> : <Text style={[styles.prompt, largerText && { fontSize: 20 * textScale, lineHeight: 30 * textScale }]}>{nameCopy.prompt}</Text>}
              <NameInput inkArt={inkArt} ref={input} accessibilityLabel={nameCopy.label}
                accessibilityHint={`${validationError ?? nameCopy.nameHelp} ${nameCopy.inputHint}`}
                descriptionId={feedbackId}
                placeholder={inkArt ? 'Your name' : nameCopy.placeholder} placeholderTextColor={inkArt ? inkPaint.pencil : "#87715b"} value={draft}
                onChangeText={setDraft}
                onSubmitEditing={() => { void submit(); }} returnKeyType="done" submitBehavior="submit"
                autoCapitalize="words" autoCorrect={false} autoComplete="off" textContentType="nickname"
                editable={!busy} selectionColor={inkArt ? inkPaint.accent : "#946723"} underlineColorAndroid="transparent"
                invalid={validationError !== null}
                style={[styles.nameField, inkArt && styles.inkField, compactInk && styles.inkCompactField, largerText && { fontSize: 25 * textScale }]} />
              {(!inkArt || error) && <View style={[styles.feedback, inkArt && styles.inkFeedback]}>
                <View style={[styles.message, compactInk && styles.inkCompactMessage, error && styles.errorMessage]}>
                  {error && <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
                    style={styles.errorIcon}><Text allowFontScaling={false} style={styles.errorGlyph}>!</Text></View>}
                  <Text key={error ? submitAttempts : 'help'} nativeID={feedbackId}
                    accessibilityRole={error ? 'alert' : undefined} accessibilityLiveRegion="polite"
                    style={[styles.feedbackText, error ? styles.errorText : inkArt ? styles.inkCopy : styles.help, compactInk && styles.inkCompactCopy,
                      largerText && { fontSize: 16 * textScale, lineHeight: 22 * textScale }]}>{error ?? nameCopy.nameHelp}</Text>
                </View>
              </View>}
              <View style={inkArt && styles.inkStart} onLayout={event => setActionRect(event.nativeEvent.layout)}>
                <HomeButton label={busy ? nameCopy.saving : saveFailed && !validationError ? nameCopy.retry : inkArt ? 'Start' : nameCopy.start}
                  icon={inkArt ? 'play' : 'next'} trailingIcon={inkArt} inkArt={inkArt} compact={compactInk} labelScale={textScale} motionEnabled={motionEnabled} loopGlow={!inkArt}
                  disabled={busy || !active} busy={busy} layoutRevision={layoutRevision}
                  onPress={() => { void submit(); }} />
              </View>
              {inkArt && <View pointerEvents="none" style={styles.inkCorners}>
                <View style={styles.mirroredSprig}><InkSprig size={30} /></View>
                <InkSprig size={30} />
              </View>}
            </View>
          </View>
          {active && musicControl && <PageMusicDock testID="name-music-dock" side={inkArt ? "left" : "right"}>{musicControl}</PageMusicDock>}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#09172d' },
  scrollContent: { flexGrow: 1 },
  composition: { flexGrow: 1, overflow: 'hidden', backgroundColor: '#09172d' },
  welcome: { width: '52%', flexGrow: 1 },
  brand: { width: '100%', alignSelf: 'center', alignItems: 'center' },
  brandShadow: { position: 'absolute', left: '-16%', top: '-8%', width: '132%', height: '126%' },
  scenicSpace: { flexGrow: 1, minHeight: 180 },
  formRegion: { width: '48%', alignItems: 'center', justifyContent: 'center' },
  form: { width: '100%', maxWidth: 410, paddingHorizontal: 12, paddingTop: 12 },
  inkScenicSpace: { minHeight: 0 },
  inkForm: { maxWidth: 360, paddingHorizontal: 27, paddingVertical: 21, borderRadius: 30, overflow: 'hidden',
    },
  inkHeading: { ...typography.heading, textAlign: 'center', color: inkPaint.pencil, fontSize: 44, lineHeight: 44 },
  inkWideHeading: { fontSize: 57, lineHeight: 57 },
  inkOrnament: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, marginBottom: 14 },
  inkCorners: { position: 'absolute', bottom: 9, left: 9, right: 9, flexDirection: 'row', justifyContent: 'space-between' },
  mirroredSprig: { transform: [{ scaleX: -1 }] },
  inkStart: { alignSelf: 'center', width: '94%', marginTop: 8 },
  inkCopy: { color: inkPaint.quiet, textAlign: 'center' },
  inkCompactMessage: { paddingHorizontal: 6, paddingVertical: 5 },
  inkCompactCopy: { fontSize: 14, lineHeight: 19 },
  inkField: { textAlign: 'left', backgroundColor: '#fff9ec', borderColor: inkPaint.border, color: inkPaint.pencil },
  inkCompactField: { minHeight: 56, fontSize: 21, paddingVertical: 8 },
  inkFeedback: { minHeight: 0, marginVertical: 1 },
  heading: { ...typography.heading, fontSize: 27, color: '#fff5dd', textAlign: 'center', lineHeight: 38,
    textShadowColor: '#27140d', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 5 },
  prompt: { ...typography.body, fontSize: 20, lineHeight: 30, textAlign: 'center', color: '#fff2d7', marginBottom: 12,
    textShadowColor: '#27140d', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 4 },
  nameField: { textAlign: 'center', borderRadius: 32, backgroundColor: '#fff7e4', borderColor: '#e9c47d', color: '#7b3621' },
  // Reserve two readable lines so ordinary validation does not move the action.
  // Larger accessibility text can grow naturally instead of being clipped.
  feedback: { minHeight: 64, marginTop: 8, marginBottom: 12, justifyContent: 'center' },
  message: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: 'transparent',
    borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8 },
  errorMessage: { backgroundColor: '#fff0da', borderColor: '#dfb57c' },
  feedbackText: { ...typography.body, flex: 1, fontSize: 16, lineHeight: 22 },
  help: { textAlign: 'center', color: '#fff2d7',
    textShadowColor: '#27140d', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3 },
  errorText: { color: '#6d3222', textAlign: 'left' },
  errorIcon: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#8f492c' },
  errorGlyph: { ...typography.label, fontSize: 16, lineHeight: 22, color: '#fff7e4' },
});
