# Moonlit Tales wordmark

The shared `MoonlitWordmark` component draws the two-line lettering, crescent, star, and leaves as SVG paths. It exposes one accessible heading, scales to its container, and can use light ink on dark scenery. The opening form and loading screens use it directly. `BrandLogo` pairs it with the live tagline where the layout calls for both.

The lettering uses individually positioned and shaped Fraunces outlines based on the supplied Ink & Colored Pencil reference. `assets/brand/moonlit-tales-wordmark.json` holds the app's path geometry. [The standalone SVG](../public/moonlit-tales-wordmark.svg) contains the same dark-ink artwork and works without a font installation. The older illustrated PNG and its provenance remain in `assets/brand/`.

## Lanterns

Both pages share `src/scenes/LanternGlow.tsx` at the luminous star center `(0.5, 0.71)` in normalized sprite coordinates. The glow sits inside each existing hanging lantern's rotation group and follows its swing. It reuses the existing eight-second accent clock and each lantern's stagger phase. Opacity varies smoothly from 0.18 to 0.30; radius varies from 0.60 to 0.64 times the sprite width. This keeps the light subtle and continuous without flashing or introducing another animation clock.

The motion-disabled state is a steady warm light (opacity 0.24, radius 0.62 times sprite width) with zero swing, independent of stale clock values. Existing scene activity handling cancels clocks for reduced motion, inactive pages, and backgrounding. Home's painted bridge/riverbank light effects are unchanged. No gameplay, saving, narration, dependencies, or native configuration changes are introduced.

## Verification

Name logo visibility update, 7 November 2026: the production web export and lint passed. Isolated Chrome review passed at 1193 × 859, 1366 × 768, 844 × 390, 568 × 320, and 720 × 320, plus explicit 1.5× CSS text sizing. The enlarged logo and feathered shadow were visually inspected; there was one loaded accessible logo, one live tagline, no horizontal overflow, and the draft survived resizing. The field and action remained reachable by scrolling in short windows. Evidence is in `.artifacts/name-logo-review/`. CSS text sizing does not establish native accessibility text behavior; native/device appearance remains unverified.

`npm run check` stopped at an unrelated readonly `positionMs` assignment in `tests/story-player/StoryPauseSession.test.tsx:66`. Running the remaining checks separately found 686 passing tests and two existing failures in `StoryPauseSession.test.tsx` and `storyNarrationWebAdapter.test.ts`; Name and branding coverage passed. The online Expo compatibility check reports 17 existing patch-version mismatches. Dependencies and native configuration were not changed for this update.

Logo component tests cover a single accessible title, separate live tagline, hidden decoration, and image-error fallback. Lantern math tests cover subtle bounded output, seamless cycles, stagger phases, and static motion-disabled output. Existing scene lifecycle tests cover clock cancellation and activity changes.

Verified on 21 October 2026: `npm run check` passed TypeScript, lint, Expo dependency compatibility, and 250 tests in 27 suites. `npm run bundle:check` exported Android/iOS Hermes and web bundles with the logo included. Dimensions, actual transparent alpha, source document/reference hashes, and the final asset checksum match the provenance record.

Headless Chrome rendered both pages at 320 × 740, 390 × 844, and 1280 × 800 with one loaded accessible logo per page and no logo/tagline clipping or runtime exceptions. The generated image was compared with the proposal and inspected against dark and cream backgrounds. Full-viewport reduced-motion frames were identical on each page. Normal-motion captures changed in both lantern regions. Captures and measurements are in the ignored `.artifacts/logo-review/` directory.

Native iOS/Android appearance, TalkBack/VoiceOver, text scaling, installed offline launch, texture memory, and device performance remain unverified. Browser and JavaScript checks do not establish native-device validation.
