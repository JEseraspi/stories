import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import artwork from '@/assets/brand/moonlit-tales-wordmark.json';
import { nameCopy } from '@/content/locales/en/name';

export const wordmarkAspectRatio = artwork.width / artwork.height;

/** Outlined lettering stays available on every platform, including before fonts load. */
export function MoonlitWordmark({ maxWidth = 280, light = false }: {
  maxWidth?: number;
  light?: boolean;
}) {
  return (
    <View testID="moonlit-wordmark" accessible accessibilityRole="header" accessibilityLabel={nameCopy.title}
      style={[styles.logo, { maxWidth }]}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${artwork.width} ${artwork.height}`}
        accessible={false} focusable={false} aria-hidden>
        {artwork.lettering.map(path => <Path key={path} d={path} fill={light ? '#fff0d4' : '#29243d'} />)}
        <Path d={artwork.crescent} fill={light ? '#c7b3e3' : '#50436b'} />
        <Path d={artwork.star} fill="#e6a134" />
        <Path d={artwork.stems} fill="none" stroke={light ? '#a4af87' : '#516248'} strokeWidth={1.6} />
        {artwork.leaves.map(path => <Path key={path} d={path} fill={light ? '#a4af87' : '#75856a'} />)}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  logo: { width: '100%', aspectRatio: wordmarkAspectRatio, alignSelf: 'center' },
});
