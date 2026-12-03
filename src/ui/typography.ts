/** Named static faces keep native and web weights consistent without synthetic bold. */
export const typography = {
  brand: { fontFamily: 'BerkshireSwash-Regular' },
  heading: { fontFamily: 'Lora-Bold' },
  body: { fontFamily: 'Lora-Regular' },
  label: { fontFamily: 'Lora-SemiBold' },
} as const;

export const largerTextMultiplier = 1.16;

/** Literal local assets: no font service or network request is needed at runtime. */
export const fontAssets = {
  'BerkshireSwash-Regular': require('@/assets/fonts/berkshire-swash/BerkshireSwash-Regular.ttf'),
  'Lora-Regular': require('@/assets/fonts/lora/Lora-Regular.ttf'),
  'Lora-SemiBold': require('@/assets/fonts/lora/Lora-SemiBold.ttf'),
  'Lora-Bold': require('@/assets/fonts/lora/Lora-Bold.ttf'),
};
