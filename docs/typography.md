# Typography

The supplied three-panel Name / Story map / Settings reference uses decorative storybook branding and a quieter serif interface. The original typeface cannot be established from the raster reference alone. These are visual matches, not an exact identification or a newly drawn font.

| Role | Bundled face | Token |
| --- | --- | --- |
| Text fallback for the illustrated logo | Berkshire Swash Regular | `typography.brand` |
| Headings and resting title | Lora Bold | `typography.heading` |
| Reading text, prompts, help, and status messages | Lora Regular | `typography.body` |
| Button labels, field labels, and nickname input | Lora SemiBold | `typography.label` |

Use tokens from `src/ui/typography.ts` on native `Text` and `TextInput`. Each weight has a static TTF and its own registered family name. Do not add `fontWeight` to these faces: the chosen file already carries its weight. Decorative moon, star, and control glyphs retain platform fonts for symbol coverage. Keep functional text live, selectable where appropriate, and scalable; do not bake lettering into scenery or disable system text scaling.

The existing Name and Home screens, shared buttons, input, dialogs, resting view, profile recovery UI, and web loading messages use these tokens. Name and Home now use the shared illustrated logo with a live Lora tagline; Berkshire Swash remains its text fallback if the image fails. See [branding](branding.md) for artwork provenance and integration. No Story map or Settings screen is introduced by this change.

`FontProvider` loads all four files using the existing `expo-font` dependency before mounting routes. `AppProviders` keeps profile ownership above the loading boundary. The startup message uses system lettering until the custom fonts are ready; a load failure exposes an accessible retry. No runtime font CDN, new dependency, or native configuration is required.

Sources: [Berkshire Swash](https://fonts.google.com/specimen/Berkshire+Swash), [Lora](https://fonts.google.com/specimen/Lora), and [Expo local font loading](https://docs.expo.dev/develop/user-interface/fonts/). Both font families are distributed under the SIL Open Font License 1.1; copies are bundled alongside the files in `assets/fonts/`. `provenance.json` records pinned upstream download URLs and SHA-256 checksums. The font binaries are unmodified.

## Verification limits

Verified on 21 October 2026: `npm run check` passed (typecheck, lint, dependency compatibility, 22 suites / 205 tests); `npm run bundle:check` exported Android, iOS, and web with all four fonts included. Font file signatures and pinned SHA-256 checksums were checked. No dependency or native configuration changed.

Automated startup checks cover deferred mounting, load failure/retry, and ignoring completion after unmount. JavaScript tests do not verify native text rendering. Review native iOS/Android and browser lettering against the reference, especially swash clearance, accented nicknames, small windows, landscape, large text, button wrapping, keyboard layout, and offline cold launch in an installed build. Exact visual acceptance and those device checks remain unverified.
