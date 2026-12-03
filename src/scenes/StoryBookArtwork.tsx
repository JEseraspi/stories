import { useId } from 'react';
import { Image, StyleSheet, Text, View, type ImageSourcePropType } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import Svg, { ClipPath, Defs, Ellipse, G, Image as SvgImage, Line, LinearGradient, Path, Polygon, RadialGradient, Rect, Stop } from 'react-native-svg';

import { storyMapBookLeatherTexture, storyMapBookPaperTexture } from '@/content/storyMapAssets';
import { getStoryBookGeometry, sampleStoryBookMotion } from '@/layout/storyBookPresentation';
import { inkPaint } from '@/ui/art/inkPilot';
import { typography } from '@/ui/typography';

import { BookCoverDepth, BookIllustrationInset } from './BookCoverDepth';
import { BookCoverGilt, BookSpineGilt, BookTitleCartouche, type BookSpineMotif } from './StoryBookGilt';
import { StoryBookSelectionGlow } from './StoryBookSelectionGlow';

export type StoryBookBinding = { leather: string; spine: string; ribbon: string; magic?: string; motif?: BookSpineMotif };
export type StoryBookArtworkProps = {
  storyId: string; source: ImageSourcePropType | undefined; title: string; width: number; height: number;
  inkArt?: boolean; labelScale: number; binding: StoryBookBinding; selected: boolean;
  clock: SharedValue<number>; motionEnabled: boolean; phase: number;
};

/** A closed, dimensional book: the native activation frame and its plaque stay still. */
export function StoryBookArtwork(props: StoryBookArtworkProps) {
  return props.inkArt ? <InkBookCover {...props} /> : <BoundBookCover {...props} />;
}

function InkBookCover({ storyId, source, width, height, binding, selected, clock, phase, motionEnabled }: StoryBookArtworkProps) {
  const lift = useAnimatedStyle(() => ({
    transform: [{ translateY: sampleStoryBookMotion(clock.value, phase, motionEnabled, 2).lift }],
  }));
  return <Animated.View testID={`book-cover-${storyId}`} pointerEvents="none" accessible={false}
    style={[ink.cover, { width, height, backgroundColor: binding.leather }, selected && ink.selected, lift]}>
    <Image testID={`ink-cover-image-${storyId}`} source={source} accessible={false} resizeMode="cover" style={ink.illustration} />
  </Animated.View>;
}

const ink = StyleSheet.create({
  cover: { borderRadius: 7, padding: 3, paddingLeft: 6, borderWidth: 1.5,
    backgroundColor: inkPaint.indigo, borderColor: inkPaint.pencil },
  selected: { borderWidth: 2.5, borderColor: inkPaint.focus },
  illustration: { width: '100%', height: '100%', borderRadius: 3 },
});

function BoundBookCover({ storyId, source, title, width, height, labelScale, binding, selected,
  clock, motionEnabled, phase }: StoryBookArtworkProps) {
  const geometry = getStoryBookGeometry(width, height);
  const { inset, volumeTop, maxLift, volumeWidth, volumeHeight, frontWidth, frontHeight, pageDepth, bottomDepth, spineWidth } = geometry;
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const volumeStyle = useAnimatedStyle(() => {
    const frame = sampleStoryBookMotion(clock.value, phase, motionEnabled, maxLift);
    return { transform: [{ perspective: 900 }, { translateY: frame.lift },
      { rotateZ: `${frame.roll}deg` }, { rotateY: `${frame.yaw}deg` }, { rotateX: `${frame.pitch}deg` }] };
  });
  const shadowStyle = useAnimatedStyle(() => {
    const frame = sampleStoryBookMotion(clock.value, phase, motionEnabled, maxLift);
    return { opacity: frame.shadowOpacity, transform: [{ scaleX: frame.shadowScale }] };
  });
  const sheenStyle = useAnimatedStyle(() => {
    const frame = sampleStoryBookMotion(clock.value, phase, motionEnabled, maxLift);
    return { opacity: frame.sheenOpacity,
      transform: [{ translateX: frame.sheenProgress * frontWidth * 1.6 - frontWidth * 0.4 }] };
  });
  const auraStyle = useAnimatedStyle(() => {
    const frame = sampleStoryBookMotion(clock.value, phase, motionEnabled, maxLift);
    return { opacity: selected ? Math.min(0.94, 0.3 + frame.auraOpacity * 1.4) : frame.auraOpacity,
      transform: [{ scale: frame.auraScale }] };
  });
  const pageGlowStyle = useAnimatedStyle(() => ({
    opacity: sampleStoryBookMotion(clock.value, phase, motionEnabled, maxLift).pageGlowOpacity,
  }));
  const ribbonStyle = useAnimatedStyle(() => ({
    transform: [{ rotateZ: `${sampleStoryBookMotion(clock.value, phase, motionEnabled, maxLift).ribbonRoll}deg` }],
  }));
  const pageLines = [0.04, 0.09, 0.13, 0.19, 0.23, 0.28, 0.34, 0.38, 0.43, 0.49,
    0.54, 0.58, 0.64, 0.69, 0.73, 0.79, 0.84, 0.88, 0.94];
  if (volumeWidth < 16 || volumeHeight < 20) return <View testID={`book-cover-${storyId}`}
    pointerEvents="none" accessible={false} style={{ width: geometry.frameWidth, height: geometry.frameHeight }} />;
  const faceWidth = frontWidth - spineWidth + 2;
  const foreedge = `${frontWidth - 1},5 ${volumeWidth - 3},${bottomDepth + 5} ${volumeWidth - 3},${volumeHeight - 6} ${frontWidth - 1},${frontHeight - 6}`;
  const bottomPages = `${spineWidth},${frontHeight - 5} ${frontWidth - 1},${frontHeight - 5} ${volumeWidth - 3},${volumeHeight - 5} ${spineWidth + pageDepth},${volumeHeight - 5}`;
  const magicColor = binding.magic ?? binding.ribbon;
  const titleInset = Math.min(7, Math.max(3, faceWidth * 0.05));
  const titleWidth = Math.max(1, faceWidth - titleInset * 2);
  const titleHeight = Math.max(52, Math.min(72, faceWidth * 0.25));
  const titleFontSize = Math.min(24 * labelScale, Math.max(12, faceWidth * 0.105));
  const spineOutline = `M${spineWidth * 0.38} 1 C${spineWidth * 0.12} 1 0.7 4 0.7 10
    V${frontHeight - 10} Q0.7 ${frontHeight - 1} ${spineWidth * 0.38} ${frontHeight - 1}
    H${spineWidth - 1} Q${spineWidth + 1} ${frontHeight - 2} ${spineWidth + 1} ${frontHeight - 7}
    V7 Q${spineWidth + 1} 1 ${spineWidth - 1} 1 Z`;
  return <View testID={`book-cover-${storyId}`} pointerEvents="none" accessible={false}
    style={{ width: geometry.frameWidth, height: geometry.frameHeight }}>
    <Animated.View testID={`book-contact-shadow-${storyId}`} style={[styles.contactShadow,
      { left: inset + 4, right: inset - 2, bottom: 0, height: 9 }, shadowStyle]} />
    <Animated.View testID={`book-volume-${storyId}`} style={[styles.volume, {
      left: inset, top: volumeTop, width: volumeWidth, height: volumeHeight,
    }, volumeStyle]}>
      <Animated.View testID={`book-edge-aura-${storyId}`} style={[styles.edgeAura,
        { width: volumeWidth + 12, height: volumeHeight + 8 }, auraStyle]}>
        <Svg width={volumeWidth + 12} height={volumeHeight + 8} focusable={false} aria-hidden>
          <Defs>
            <RadialGradient id={`edge-aura-${id}`} cx="50%" cy="50%" rx="50%" ry="50%">
              <Stop offset="0%" stopColor="#fff6d4" stopOpacity={0.8} />
              <Stop offset="25%" stopColor={magicColor} stopOpacity={0.65} />
              <Stop offset="100%" stopColor={magicColor} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Ellipse cx={7} cy={volumeHeight * 0.48} rx={7} ry={volumeHeight * 0.42} fill={`url(#edge-aura-${id})`} />
          <Ellipse cx={volumeWidth + 4} cy={volumeHeight * 0.54} rx={8} ry={volumeHeight * 0.4} fill={`url(#edge-aura-${id})`} />
          <Ellipse cx={volumeWidth * 0.51 + 6} cy={5} rx={volumeWidth * 0.47} ry={6} fill={`url(#edge-aura-${id})`} />
          <Ellipse cx={volumeWidth * 0.54 + 6} cy={volumeHeight + 2} rx={volumeWidth * 0.4} ry={6} fill={`url(#edge-aura-${id})`} />
        </Svg>
      </Animated.View>
      <Svg testID={`book-pages-${storyId}`} width={volumeWidth} height={volumeHeight}
        style={StyleSheet.absoluteFill} focusable={false} aria-hidden>
        <Defs>
          <ClipPath id={`foreedge-clip-${id}`}><Polygon points={foreedge} /></ClipPath>
          <ClipPath id={`bottom-pages-clip-${id}`}><Polygon points={bottomPages} /></ClipPath>
          <ClipPath id={`back-board-clip-${id}`}>
            <Rect x={pageDepth - 1} y={bottomDepth} width={frontWidth} height={frontHeight - 1} rx={5} />
          </ClipPath>
          <LinearGradient id={`pages-${id}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <Stop offset="0%" stopColor="#ad8753" /><Stop offset="24%" stopColor="#ffe3a6" />
            <Stop offset="65%" stopColor="#e8d1a2" /><Stop offset="100%" stopColor="#aa8051" />
          </LinearGradient>
          <LinearGradient id={`bottom-pages-${id}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor="#957143" /><Stop offset="45%" stopColor="#f8e8be" />
            <Stop offset="100%" stopColor="#ba9058" />
          </LinearGradient>
        </Defs>
        <Rect x={pageDepth - 1} y={bottomDepth} width={frontWidth} height={frontHeight - 1}
          rx={5} fill={binding.spine} stroke="#a87534" strokeWidth={2.5} />
        <G clipPath={`url(#back-board-clip-${id})`}>
          <SvgImage href={storyMapBookLeatherTexture} x={pageDepth - 1} y={bottomDepth}
            width={frontWidth} height={frontHeight - 1} preserveAspectRatio="xMidYMid slice" opacity={0.2} />
        </G>
        <Polygon points={foreedge}
          fill={`url(#pages-${id})`} stroke="#76512c" strokeWidth={0.8} />
        <G clipPath={`url(#foreedge-clip-${id})`}>
          <SvgImage testID={`book-paper-foreedge-${storyId}`} href={storyMapBookPaperTexture}
            x={frontWidth - 1} y={5} width={pageDepth + 2} height={volumeHeight - 10}
            preserveAspectRatio="xMidYMid slice" opacity={0.36} />
          {pageLines.map((fraction, index) => {
            const x = frontWidth + (pageDepth - 4) * fraction;
            const start = 5 + bottomDepth * fraction;
            const end = frontHeight - 6 + bottomDepth * fraction;
            const bend = index % 3 === 0 ? 0.35 : -0.2;
            return <Path key={fraction} d={`M${x} ${start} Q${x + bend} ${(start + end) / 2} ${x} ${end}`}
              stroke={index % 4 === 0 ? '#725939' : '#b49a6d'} strokeWidth={index % 4 === 0 ? 0.4 : 0.25}
              opacity={index % 4 === 0 ? 0.56 : 0.42} fill="none" />;
          })}
        </G>
        <Polygon points={bottomPages}
          fill={`url(#bottom-pages-${id})`} stroke="#76512c" strokeWidth={0.8} />
        <G clipPath={`url(#bottom-pages-clip-${id})`}>
          <SvgImage testID={`book-paper-bottom-${storyId}`} href={storyMapBookPaperTexture}
            x={spineWidth} y={frontHeight - 5} width={volumeWidth - spineWidth} height={bottomDepth + 2}
            preserveAspectRatio="xMidYMid slice" opacity={0.32} />
          {[0.12, 0.23, 0.37, 0.49, 0.64, 0.76, 0.89].map((fraction, index) => <Line key={fraction}
            x1={spineWidth + pageDepth * fraction} y1={frontHeight - 5 + bottomDepth * fraction}
            x2={frontWidth + (pageDepth - 3) * fraction} y2={frontHeight - 5 + bottomDepth * fraction}
            stroke={index % 3 === 0 ? '#927347' : '#c4ad83'} strokeWidth={0.3} opacity={0.65} />)}
        </G>
      </Svg>
      <Animated.View testID={`book-page-glow-${storyId}`} style={[StyleSheet.absoluteFill, pageGlowStyle]}>
        <Svg width={volumeWidth} height={volumeHeight} focusable={false} aria-hidden>
          <Defs>
            <LinearGradient id={`page-light-${id}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#fff9d6" stopOpacity={0} />
              <Stop offset="48%" stopColor="#fff9d6" stopOpacity={0.8} />
              <Stop offset="100%" stopColor={magicColor} stopOpacity={0.2} />
            </LinearGradient>
          </Defs>
          <Polygon points={foreedge} fill={`url(#page-light-${id})`} />
          <Polygon points={bottomPages} fill={`url(#page-light-${id})`} />
        </Svg>
      </Animated.View>
      <BookCoverDepth width={volumeWidth} height={volumeHeight} frontWidth={frontWidth} frontHeight={frontHeight}
        leather={binding.leather} spine={binding.spine} idPrefix={`${id}-depth`} />
      <View testID={`book-front-board-${storyId}`} style={[styles.frontBoard,
        { width: frontWidth, height: frontHeight, backgroundColor: binding.leather }, selected && styles.selected]}>
        <View style={[styles.frontFace, { left: spineWidth - 2, backgroundColor: binding.leather }]}>
          <View style={styles.artworkClip}>
            <Image source={source} accessible={false} resizeMode="cover" style={styles.artwork} />
            <View pointerEvents="none" accessible={false} style={styles.artworkShade} />
            <BookIllustrationInset idPrefix={`${id}-art`} />
          </View>
          <Svg width={faceWidth} height={frontHeight} style={StyleSheet.absoluteFill} focusable={false} aria-hidden>
            <Defs>
              <ClipPath id={`leather-rim-clip-${id}`}>
                <Path d={`M0 0 H${faceWidth} V${frontHeight} H0 Z M7 7 V${frontHeight - 7} H${faceWidth - 7} V7 Z`}
                  fillRule="evenodd" clipRule="evenodd" />
              </ClipPath>
            </Defs>
            <G clipPath={`url(#leather-rim-clip-${id})`}>
              <SvgImage testID={`book-leather-rim-${storyId}`} href={storyMapBookLeatherTexture}
                width={faceWidth} height={frontHeight} preserveAspectRatio="xMidYMid slice" opacity={0.29} />
              <Rect x={3.5} y={3.5} width={Math.max(0, faceWidth - 7)} height={Math.max(0, frontHeight - 7)}
                rx={3} stroke="#d5c1a0" strokeWidth={0.5} strokeDasharray="1.2 2.4" opacity={0.48} fill="none" />
              <Path d={`M7 1 H${Math.min(19, faceWidth / 3)} M${faceWidth - 3} 13 V25 M${faceWidth - 14} ${frontHeight - 2} H${faceWidth - 5}`}
                stroke="#e8d5ab" strokeWidth={0.7} opacity={0.55} fill="none" />
            </G>
          </Svg>
          <View style={styles.embossedRecess} />
          <View style={styles.foilRim} />
          <BookCoverGilt width={faceWidth} height={frontHeight} idPrefix={`${id}-cover`} />
          <View style={styles.coverBevel} />
          <View style={styles.coverTopHighlight} /><View style={styles.coverRightShade} />
          <View testID={`book-title-panel-${storyId}`} style={[styles.coverTitlePanel,
            { left: titleInset, width: titleWidth, height: titleHeight,
              paddingHorizontal: Math.min(10, Math.max(4, faceWidth * 0.035)) }]}>
            <BookTitleCartouche width={titleWidth} height={titleHeight} color={binding.spine} idPrefix={`${id}-title`} />
            <Text accessible={false} maxFontSizeMultiplier={1.2}
              style={[styles.coverTitle, { fontSize: titleFontSize, lineHeight: titleFontSize * 1.24 }]}>{title}</Text>
          </View>
          <Animated.View testID={`book-ribbon-${storyId}`} style={[styles.ribbon,
            { width: Math.min(40, Math.max(22, width * 0.13)), height: Math.max(44, Math.min(100, frontHeight * 0.27)),
              right: '22%', opacity: selected ? 1 : 0 }, ribbonStyle]}>
            <Svg width="100%" height="100%" viewBox="0 0 36 86" preserveAspectRatio="none" focusable={false} aria-hidden>
              <Defs><LinearGradient id={`ribbon-gold-${id}`} x1="0%" y1="0%" x2="100%" y2="0%">
                <Stop offset="0%" stopColor="#ffdc80" /><Stop offset="45%" stopColor={binding.ribbon} />
                <Stop offset="100%" stopColor="#ffb124" />
              </LinearGradient></Defs>
              <Path d="M1 0 H35 V84 L18 70 L1 84 Z" fill={`url(#ribbon-gold-${id})`} stroke="#ffebac" strokeWidth={2} />
              <Path d="M18 31 L21 41 L31 44 L23 50 L23 61 L18 55 L10 61 L12 50 L5 44 L15 41 Z" fill="#fff5b7" />
            </Svg>
          </Animated.View>
        </View>
        <Svg width={spineWidth + 3} height={frontHeight} style={styles.spine} focusable={false} aria-hidden>
          <Defs>
            <ClipPath id={`spine-grain-clip-${id}`}>
              <Path d={spineOutline} />
            </ClipPath>
            <LinearGradient id={`spine-${id}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <Stop offset="0%" stopColor="#010707" />
              <Stop offset="12%" stopColor={binding.spine} />
              <Stop offset="30%" stopColor={binding.leather} />
              <Stop offset="43%" stopColor={binding.leather} />
              <Stop offset="66%" stopColor={binding.spine} />
              <Stop offset="87%" stopColor="#061614" />
              <Stop offset="100%" stopColor="#020605" />
            </LinearGradient>
            <LinearGradient id={`spine-light-${id}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <Stop offset="0%" stopColor="#ffedb0" stopOpacity={0} />
              <Stop offset="25%" stopColor="#ffedb0" stopOpacity={0.08} />
              <Stop offset="37%" stopColor="#fff5d1" stopOpacity={0.24} />
              <Stop offset="53%" stopColor="#ffedb0" stopOpacity={0.06} />
              <Stop offset="100%" stopColor="#ffedb0" stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Path d={spineOutline} fill={`url(#spine-${id})`} stroke="#9b7a3d" strokeWidth={1.2} />
          <G clipPath={`url(#spine-grain-clip-${id})`}>
            <SvgImage testID={`book-leather-spine-${storyId}`} href={storyMapBookLeatherTexture}
              x={0} y={0} width={spineWidth + 3} height={frontHeight}
              preserveAspectRatio="xMidYMid slice" opacity={0.22} />
            <Path d={spineOutline} fill={`url(#spine-light-${id})`} />
            <Path d={`M${spineWidth * 0.2} 8 Q${spineWidth * 0.12} ${frontHeight / 2} ${spineWidth * 0.2} ${frontHeight - 8}`}
              stroke="#d0c591" strokeWidth={0.6} opacity={0.35} fill="none" />
            <Path d={`M${spineWidth - 2} 8 V${frontHeight - 8}`} stroke="#010706" strokeWidth={3.2} opacity={0.8} />
            <Path d={`M${spineWidth - 4} 8 V${frontHeight - 8}`} stroke="#d9ba74" strokeWidth={0.65} opacity={0.55} />
          </G>
        </Svg>
        <View style={[styles.spine, { width: spineWidth + 3, height: frontHeight }]}>
          <BookSpineGilt width={spineWidth + 3} height={frontHeight} motif={binding.motif ?? 'moon'} idPrefix={`${id}-spine`} />
        </View>
        <View style={[styles.joint, { left: spineWidth - 3 }]} />
        <View style={[styles.jointHighlight, { left: spineWidth + 2 }]} />
        <View style={[styles.foilTrack, { left: spineWidth + 5, right: 6 }]}>
          <Animated.View testID={`book-sheen-${storyId}`} style={[styles.sheen,
            { width: frontWidth * 0.34 }, sheenStyle]} />
        </View>
        {selected && <StoryBookSelectionGlow storyId={storyId} width={frontWidth} height={frontHeight}
          motionEnabled={motionEnabled} />}
      </View>
    </Animated.View>
  </View>;
}

const styles = StyleSheet.create({
  volume: { position: 'absolute' },
  edgeAura: { position: 'absolute', left: -6, top: -4 },
  selected: { shadowColor: '#ffc257', shadowOpacity: 1, shadowRadius: 13,
    shadowOffset: { width: 0, height: 0 },
    boxShadow: '0 0 3px 1px #fff1b8ef, 0 0 7px 2px #ffc451e6, 0 0 9px 2px #ffaf2cbd' },
  contactShadow: { position: 'absolute', borderRadius: 100, backgroundColor: '#140904',
    shadowColor: '#000', shadowOpacity: 0.9, shadowRadius: 5, shadowOffset: { width: 2, height: 2 } },
  frontBoard: { position: 'absolute', top: 0, left: 0, borderRadius: 9,
    boxShadow: '3px 4px 3px #060a07b3' },
  frontFace: { position: 'absolute', top: 0, right: 0, bottom: 0,
    borderTopRightRadius: 9, borderBottomRightRadius: 9, padding: 8, overflow: 'hidden' },
  artworkClip: { flex: 1, borderRadius: 3, overflow: 'hidden', backgroundColor: '#183732' },
  artwork: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  artworkShade: { ...StyleSheet.absoluteFill, backgroundColor: '#0b081614' },
  foilRim: { ...StyleSheet.absoluteFill, margin: 7, borderColor: '#f1d18a', borderWidth: 1, borderRadius: 3 },
  embossedRecess: { ...StyleSheet.absoluteFill, margin: 6, borderColor: '#241b0e99', borderWidth: 1.5, borderRadius: 4 },
  coverBevel: { ...StyleSheet.absoluteFill, borderRadius: 8, borderTopWidth: 1.5, borderTopColor: '#fff0ae99',
    borderLeftWidth: 1, borderLeftColor: '#e7c77870', borderRightWidth: 2.5, borderRightColor: '#172019cc',
    borderBottomWidth: 3, borderBottomColor: '#09130ed9' },
  coverTopHighlight: { position: 'absolute', top: 0, left: 3, right: 3, height: 2, backgroundColor: '#ffecb5b0' },
  coverRightShade: { position: 'absolute', top: 2, bottom: 2, right: 0, width: 3, backgroundColor: '#1e130a70' },
  spine: { position: 'absolute', left: -1, top: -1 },
  joint: { position: 'absolute', top: 4, bottom: 3, width: 5, backgroundColor: '#010907db',
    borderRightColor: '#a57d3e99', borderRightWidth: 0.7, borderRadius: 3 },
  jointHighlight: { position: 'absolute', top: 6, bottom: 6, width: 1, backgroundColor: '#f6d28a99' },
  coverTitlePanel: { position: 'absolute', bottom: 9,
    paddingVertical: 6, alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 2, shadowOffset: { width: 0, height: 2 } },
  coverTitle: { ...typography.label, color: '#fff0ae', textAlign: 'center',
    textShadowColor: '#251306', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 2 },
  ribbon: { position: 'absolute', top: -2, transformOrigin: '50% 0%' },
  foilTrack: { position: 'absolute', top: 2, height: 3, overflow: 'hidden', borderRadius: 2 },
  sheen: { position: 'absolute', top: 0, height: 2, backgroundColor: '#fff8d4', borderRadius: 2,
    shadowColor: '#ffe09b', shadowOpacity: 0.9, shadowRadius: 3, shadowOffset: { width: 0, height: 0 } },
});
