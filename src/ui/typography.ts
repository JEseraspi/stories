/** Static weights from the same serif family keep native and web rendering consistent. */
export const typography = {
  brand: { fontFamily: 'Fraunces-Bold' },
  heading: { fontFamily: 'Fraunces-Bold' },
  body: { fontFamily: 'Fraunces-Regular' },
  italic: { fontFamily: 'Fraunces-Italic' },
  label: { fontFamily: 'Fraunces-SemiBold' },
} as const;

export const largerTextMultiplier = 1.16;

/** Bundled assets keep the lettering available offline. */
export const fontAssets = {
  'Fraunces-Italic': require('@/assets/fonts/fraunces/Fraunces-Italic.ttf'),
  'Fraunces-Regular': require('@/assets/fonts/fraunces/Fraunces-Regular.ttf'),
  'Fraunces-SemiBold': require('@/assets/fonts/fraunces/Fraunces-SemiBold.ttf'),
  'Fraunces-Bold': require('@/assets/fonts/fraunces/Fraunces-Bold.ttf'),
};
