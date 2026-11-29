# Landscape-only presentation

The explicit 30 October 2026 request replaces the original dual-orientation plan with landscape-only UI. Name, Home, Settings, Story Map, loading, and native overlays use landscape compositions. The source proposal and `techstack.md` remain unchanged as historical specifications.

`app.json` requests landscape at native launch. iPhone and iPad support landscape-left and landscape-right; iOS full-screen configuration avoids the former multitasking configuration adding portrait orientations. Installed development clients need rebuilding after this native configuration change. The web orientation preference is landscape where supported; normal browser tabs keep their own window dimensions, so review the preview in a landscape viewport.

Screen sizing still responds to phone/tablet width, short heights, safe-area insets, keyboard space, and larger text. Native text and controls retain scrolling when needed. Profile, settings, music ownership, drafts, and previews stay above or independent from replaceable scenery. Reduced motion remains available. Portrait composition branches, anchor sets, and runtime asset registrations have been removed.

Short landscape Home places a smaller logo over the left scenery and keeps its greeting and three actions in a compact right panel. Name reserves separate space for its logo and fox. Settings uses two control columns in a broad parchment panel at short heights, retaining its decorative left card on larger displays. Goodnight and exit dialogs use horizontal arrangements. Story Map keeps Previous/Next controls outside vertical page scrolling on short windows, uses the landscape library painting and anchors throughout, and presents preview artwork beside the story introduction. The retired vertical trail renderer and fox-side hanging-lamp branch have been removed.

The following nine portrait screen files were removed, totaling 23,475,625 compressed bytes (about 22.39 MiB):

- `assets/home/moonlit-valley.png`
- `assets/home/moonlit-valley-motion.png`
- `assets/name/treehouse-compact.png`
- `assets/settings/moonlit-room.png`
- `assets/settings/moonlit-room-borderless.png`
- `assets/settings/moonlit-room-clean.png`
- `assets/story-map/story-library-portrait.png`
- `assets/story-map/story-trail-portrait.png`
- `assets/story-map/story-trail-continuation.png`

Tall transparent props such as the arched door and star lantern remain valid independent layers. Production JSON retains original prompts, hashes, source references, and historical reviews, with explicit retirement records for removed files. No new visual or audio assets were generated.

Source/configuration changes require `npm run check`; native configuration changes also require `npm run doctor`. Bundle exports establish JavaScript import and asset resolution only. The integrated conversion results below distinguish automated and browser evidence from native acceptance.

## Conversion verification, 30 October 2026

- `EXPO_OFFLINE=1 npm run check` passed TypeScript, ESLint, installed/offline dependency metadata, and 507 tests in 66 suites. The ordinary online dependency step was blocked by sandbox network access; Expo warns that offline dependency validation is less reliable.
- `npm run doctor` ran with network access: 19/20 checks passed. Its compatibility check reports 15 existing packages behind current Expo SDK patch recommendations. No dependencies or lockfile versions changed for this conversion.
- `npm run bundle:check` passed Android and iOS Hermes exports plus the production web export. The installed Hermes executable required execution outside the sandbox. These are bundle exports, not compiled or installed native binaries.
- Expo native configuration introspection confirmed Android `screenOrientation=landscape`, iPhone and iPad landscape-left/right only, and `UIRequiresFullScreen=true`.
- Isolated headless Chrome reviewed Name, Home, Settings, and Story Map at 568 × 320, 844 × 390, and 1366 × 768. All 12 page/viewport combinations had no document-width overflow. The review also saved a nickname through the real Name form, retained an open story preview through landscape resizing, verified fixed shelf controls, and checked the reachable Goodnight return control. Home's three primary controls were visible at all three sizes. Seventeen captures and measured results are in `.artifacts/landscape-review/`; no runtime exceptions were observed. The review used system reduced motion; it does not establish native rendering, OS text scaling, keyboard behavior, or animation fidelity.

Native cold launch while the device is held upright, both landscape rotations, phone/tablet cutouts, keyboard and large-text fit, installed offline loading, accessibility, visual/audio continuity, and device performance remain unverified until exercised in rebuilt installed binaries. Browser previews and JavaScript tests do not establish native orientation behavior. Historical portrait-size captures in earlier documents describe superseded revisions.
