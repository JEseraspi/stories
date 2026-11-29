/** Bundled branding artwork is available without a network connection. */
export const brandAssets = {
  logo: require('@/assets/brand/moonlit-tales-logo.png'),
} as const;

/** Match the tightly framed source image so the complete logo remains visible. */
export const brandLogoAspectRatio = 1536 / 1024;

/** Clear source padding below the lettering, retaining 21px of safe edge space. */
export const brandLogoBottomPaddingPerWidth = (1024 - 890) / 1536;
