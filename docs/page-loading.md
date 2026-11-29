# Page loading presentation

The shared `src/ui/loading/PageLoadingScreen.tsx` follows the landscape loading UX supplied on 30 October 2026. A bundled illustrated forest frames a caped fox reading a glowing emerald storybook on the left, with the existing gold Moonlit Tales logo, live “A little magic is on its way” headline, caller-supplied status, and animated gold progress bar on the right. The default status is “Getting your story ready”. The background contains no functional text or progress UI.

## Artwork and layout

`assets/loading/fox-storybook-wide.png` is a static 1586 × 992 opaque plate generated with the built-in image tool using the supplied loading image and the inspected proposal style sample. Its prompt, reference provenance, protected regions, hash, and decoded size (about 6 MiB) are recorded in `assets/loading/production.json`. `src/content/loadingAssets.ts` resolves it with a literal local require. The existing transparent brand logo is reused. There is no runtime image generation or network asset dependency.

The image covers the landscape window; the native UI occupies the quieter right side. Safe areas and available height determine padding and logo size. Copy wraps and the UI can scroll vertically in short or enlarged-text windows while scenery stays fixed. Logo or scenery decoding failures retain readable native text and progress against a navy fallback. The font-loading boundary supplies system text so it does not depend on the fonts being loaded.

The loader uses native views, images, text, SVG, and Reanimated. It remains independent of Skia/CanvasKit and destination modules, including at initial launch.

## Progress and motion

`src/scenes/LoadingProgressBar.tsx` renders a gold-rimmed track, gradient fill, glow, and star at the moving edge. For authored transitions, the existing `useLoadingProgress` shared value advances from 0 to 1 across the 1450 ms hold. For font/profile/CanvasKit waits with unknown readiness, a repeating gold trail sweeps across the track without inventing a numeric resource percentage. The scenery and book stay fixed. The requested fox animation adds a brief eye-only blink through `LoadingFoxEyes`, using a separately generated aligned eyelid image clipped to the two eye sockets. It waits for the background's `onLoad`, shares its centered cover transform, and stops with the existing motion gate. See [character animation](character-animation.md) for assets and current verification.

`src/ui/loading/LoadingProgress.tsx` provides one native accessible progress bar. Timed values expose elapsed page-presentation time from 0 to 100, with no visible numeric countdown. Unknown waits expose “Loading” and busy state without a numeric value. A bounded 80 ms timer updates the semantic readout separately from memoized artwork; the exact deadline completes the readout and stops its interval. Reflow and motion changes preserve that deadline, and unmount cancels timers.

`useSceneActivity` gates animation on the live OS motion preference, root/local Gentle motion preference, foreground state, and route activity. Motion stays off until the OS preference is known. Reduced motion uses a still partial gold fill and star while real loading remains pending; it requires no animation completion callback. The root provider retains its brief 300 ms static page transition. Inactive/background visual clocks are cancelled.

The earlier silhouette fox/grass track and numeric remaining-time helper are no longer mounted by the shared loading screen. Their existing standalone implementations/tests remain available; they are not additional runtime layers.

## Ownership and integration

`PageTransitionProvider` remains above fonts/routes and below existing durable profile/music/settings owners. It observes pathname changes and presents the same bounded 1600 ms page-turn interval, including its final 150 ms fade. Navigation starts immediately and never waits for the bar. Initial/same-path renders do not trigger an overlay; the explicit Name → Home request remains after the durable profile save. Newer changes supersede old deadlines. Destination state stays mounted, with controls blocked from touch/accessibility until the overlay clears.

The live motion guard remains the sole authority for the fade; approved timing calls retain `ReduceMotion.Never` to avoid Reanimated’s stale cached startup preference. Backgrounding cancels the overlay rather than replaying it on return.

Name/Home/Settings web entries reuse this screen during CanvasKit bootstrap and dynamic module loading. It leaves when that boundary resolves, with no minimum wait. Font/profile errors retain their existing retry controls. Loading does not save, navigate, or start audio.

## Verification

Automated behavior checks cover native status/system text, logo/scenery failure, motion/context gates, one progress-bar accessibility target, indeterminate semantics, exact timed completion, timer cleanup, and retained deadlines through reflow. Existing transition/provider lifecycle tests remain in scope.

Verified on 30 October 2026:

- `npm run check` with `EXPO_OFFLINE=1` passed TypeScript, lint, installed-SDK dependency validation, and all 528 tests in 67 suites. The normal online dependency check was blocked by the environment’s network permissions; offline validation checks the installed baseline, not current online recommendations.
- After adding explicit ARIA aliases required by the installed React Native Web version, the 17 focused loading tests, lint, and TypeScript passed. Both native aggregate accessibility props and web ARIA values are supplied; unknown waits omit numeric values on both platforms.
- `npm run bundle:check` passed web and Android/iOS Hermes exports. The installed Hermes executable required running the local export outside the filesystem sandbox. These are JavaScript/bytecode exports, not installed native builds.
- Chrome headless reviewed 1280 × 800, 610 × 458, 844 × 390, and 740 × 280 landscape windows. Artwork decoded, copy stayed within the window, and scrolling kept the bar reachable in short/enlarged-text layouts. Native enlarged text was approximated by a browser font-size increase, not device-tested.
- With a real CanvasKit request held, the indeterminate bar moved; live OS reduced motion made it static. Releasing the request cleared the loader. Home → Story Map displayed increasing elapsed transition values and cleared at its destination. No runtime exceptions were recorded. Screenshots and results are under `.artifacts/loading-ux-review/`.

Prior screenshots and results under `.artifacts/loading-review/` document the retired silhouette presentation and do not validate the new artwork.

Native Android/iOS appearance, cold launch and image decode timing, physical-device frame pacing, installed offline behavior, TalkBack/VoiceOver, cutouts, and native enlarged text remain unverified. JavaScript checks, exports, and desktop browser review do not establish those results.
