# Architecture

Current orientation policy: the app is landscape-only, including initial launch and native modal presentations. All screens share landscape artwork and composition; sizing, safe areas, keyboard avoidance, short-window scrolling, and enlarged text remain adaptive. This explicitly requested change supersedes the original dual-orientation guidance in `techstack.md` without rewriting that historical specification. See [landscape configuration and verification](landscape-implementation.md).

Status: foundation, Name, Home, Settings, Story Map, and the first requested playable story, **Bibi & Bella’s Goodnight Promise**. The library has one playable book and ten manuscript previews. A pure TypeScript story engine, root session coordinator, native SQLite/web progress adapters, generated character poses, and bundled narration now support that story. See [first-story implementation](bibi-bella-story.md) and [player integration](story-player-implementation.md). The existing page details below describe the earlier foundation; statements that story support was deferred are superseded by this implementation section. Native/device acceptance remains unverified.

## First playable story

`src/content/stories/bibiBella.ts` defines four versioned scenes and eight kind choices; English prose lives in `src/content/locales/en/bibiBella.ts`. Both branches per scene rejoin. The first book’s existing identity and synopsis are adapted into short authored text for children age four and above; a complete original Bibi manuscript was not present in the supplied UX document. No other catalog story becomes playable.

`src/game/storyTypes.ts` and `storyEngine.ts` own pure contracts, validation, guarded state proposals, and restoration validation. `src/game/session/StorySessionProvider.tsx` owns the session above Router and landscape layout. Its injected serialized service coordinator commits before publishing branch feedback, persists revision/run identity, retains historical completion through replay, and rejects duplicate or stale actions. Native storage uses versioned SQLite transactions; web preview uses one versioned localStorage record per story. Current content compatibility is explicitly checked; incompatible bookmarks fail visibly without being overwritten.

`src/app/story.tsx` connects navigation to `src/ui/story-player/StoryPlayScreen.tsx`. Text and large picture choices are native controls. Spoken choice help previews on the first tap and confirms the same choice on the next; screen readers use standard activation. The reading pane scrolls for short landscape windows and larger text. Pause, settings return, confirmed replay, saved continuation, and a quiet Goodnight presentation share the durable owner.

`src/scenes/BibiBellaScene.tsx` renders local generated scenery/registered character frames in Skia; web uses the equivalent image-atlas presentation without a new CanvasKit owner. Reactions consume committed state. Presentation clocks, reduced-motion behavior, and landscape reflow do not change story progress. The Pets workflow informs pose identity/registration and motion review; this does not create or activate a ChatGPT account pet.

Story narration uses 21 separately bundled English WAV files and token-guarded native/web adapters. The 7 November voice replacement uses the stock Kokoro Heart storyteller (`af_heart`, `kokoro-heart-en-us`) at an unhurried pace, replacing Microsoft Zira while preserving scripts and stable IDs. Local neural synthesis is an isolated authoring step; the app bundles 24,000 Hz mono PCM16 recordings and has no runtime model or speech-service request. The version 2 narration-only bookmark upgrade fully validates version 1 saves before restarting an unfinished line at zero, preserving branches, progress, and finished narration. The story turns off welcome music before narration; its soundtrack is narration and intentional quiet. One synthesized voice is present; voice labels elsewhere do not establish a second story voice. The pack remains an integrated generated draft; audible transcript/comfort, listening acceptance, native playback, and installed offline behavior remain unverified. See [audio provenance](audio/bibi-bella.md).

The explicit Read to me action belongs to the root session provider. It applies audible gain and requests the current clip in the user’s tap before persisting the requested unmute/read-to-me preference. Muted/zero-volume sessions suppress speech rather than running silent clips or recording them as heard. Narration preparation/playback/error/mute remain distinct; presentation exposes clear sound and reading-mode controls without owning an audio instance.

## Dependency direction

The 31 October 2026 Story Map revision replaces horizontal shelf browsing and the inline preview with explicit Previous / Next page controls and a centered landscape parchment popup over a dimmed collection. No preview opens initially. It retains all eleven manuscript previews and adds no story engine, progress persistence or new service ownership; see [reference storybook page](storybook-reference.md).

```mermaid
flowchart TD
  Routes[Expo Router routes] --> Providers[Root provider composition]
  Routes --> UI[Native controls and reading panels]
  Routes --> Layout[Adaptive presentation]
  Layout --> Scenes[Skia scene renderer]
  Providers --> Session[Future session provider and coordinator]
  Session --> Engine[Pure reducer and guards]
  Session --> Services[Audio, SQLite, assets, lifecycle]
  Engine --> Content[Story contracts and validated content]
  Layout --> Fold[Local fold adapter]
```

Arrows represent permitted dependencies, not all connected runtime features. Router, Name/Home native controls, Skia/Reanimated scenery, adaptive composition, and the root profile/safe-area providers currently run. `src/game/profile.ts` contains pure nickname validation and the profile contract. `src/game/session/` remains the future story React integration boundary; other game directories stay independent of React and native libraries.

## Ownership

| Boundary | Owns | Must not own |
| --- | --- | --- |
| `src/app/` | Route entry points and navigation composition | Story transitions, direct database writes, or narration startup |
| `src/providers/` | Long-lived provider wiring above the navigator | Scene-specific layout or drawing |
| `src/game/` excluding `session/` | Domain types, pure state proposals, events, guards, commands, validation | React, Router, Skia, Expo, SQLite, audio, timers, or device APIs |
| `src/game/session/` | Future provider/reducer integration and serialized command coordination | Frame-by-frame visual state |
| `src/content/stories/` | Versioned declarative story definitions and branch links | Executable expressions, arbitrary asset paths, or localized prose |
| `src/content/locales/` | UI text, choice labels, narration text keyed by locale | Branching logic |
| `src/scenes/` | Drawing, layers, reactions, effects, hit-area mapping | Saving, narration ownership, or authoritative story progression |
| `src/ui/` | Native text, controls, dialogs, accessibility | Independent progress commits or audio players |
| `src/layout/` | Current window dimensions, insets, fold regions, scene transforms | Restarting or replacing the session on reflow |
| `src/services/` | Platform adapters and side-effect execution | Inferring or changing story outcomes independently |
| `modules/fold-layout/` | Future Android fold data and unsupported-platform adapter | Story state or device-model heuristics |

ESLint enforces native/service import restrictions for the engine and service restrictions for presentation. These rules complement code review; they are not a full dependency-graph verifier.

## State boundaries

1. Persistent progress: the local child profile currently uses a dedicated versioned SQLite database on native and browser localStorage in web preview. Settings, per-story bookmarks, choices, completion badges, and checkpoints remain deferred.
2. Live session: underlying phase, narration position/token, paused state, preview, focus, and active bedtime time. A future root provider will own the session.
3. Visual state: motion clocks, particles, blink frames, and layout measurements. Reanimated/Skia and presentation will own these values; they will never be written per frame to SQLite.

`src/providers/AppProviders.tsx` composes the safe-area, ProfileProvider, and WelcomeMusicProvider above `Stack` and any responsive landscape renderer. A FontProvider inside these owners loads bundled typography before mounting routes, with readable loading and retry states; see [typography](typography.md). The profile provider restores through an injected repository and serialized coordinator, and publishes a nickname only after a successful save. Welcome music has an independent serialized coordinator and platform adapter; Name → Home, profile updates, and reflow do not replace it. Music enablement/position is live state, not profile or story progress. Future story session ownership stays here above the navigator. No empty session provider is added.

Page changes share a root `PageTransitionProvider` above fonts and routes, inside the existing durable owners. It presents bundled landscape fox-and-storybook scenery, native loading text, and an animated gold progress bar while leaving destination navigation and resource readiness independent. Name → Home requests this same presentation after the durable profile update even though its pathname stays unchanged. Early font/profile loading and web CanvasKit/module loading reuse the same Skia-independent presentation. Timed page transitions expose elapsed presentation progress; unknown resource waits remain indeterminate. Reduced motion retains a brief static transition and keeps real loading static; see [page loading](page-loading.md).

## Future command flow

The engine will accept state plus a typed event and return a state proposal plus commands. A session coordinator will execute those commands using injected service adapters and dispatch success/failure events. Rendering must not become the trigger for saves or narration.

Choice handling will use a unique `(runId, sceneId, choiceSlotId)` identity and an expected checkpoint revision. A transaction must commit the choice, flags, and checkpoint before reaction or navigation. Writes will be serialized; stale scene/playback callbacks will be rejected. Save failures must retain a recoverable prior checkpoint. No reducer, command runner, transaction, or checkpoint schema is implemented yet.

Replay will only replay narration. Scene completion and historical completion badges will remain separate from current replay bookmarks. Layout changes, pause, navigation, and process recovery must preserve semantic story state as specified in sections 6, 9, and 10 of `techstack.md`.

## Platform boundaries

- Existing page companions share presentation-only curiosity curves and locally bundled pose atlases. Skia interpolates registered painted frames in bounded isolated layers; the native image renderer selects preblended frames at full opacity. Original stills support loading/error and reduced-motion recovery. These clocks and frames add no session or service owner; see [character animation](character-animation.md).
- Reanimated and Worklets handle UI transforms and timing. Expo's Babel preset supplies the Worklets integration; no redundant Babel plugin is added.
- Skia v2 draws illustrated scenes. Native components retain readable text, input, focus, and accessible activation.
- The narrow welcome-music coordinator owns one bundled loop across Name and Home, with fade-in, immediate mute, Goodnight fade-out, cancellation, interruption suspension, and explicit resume. Native playback uses the installed `expo-audio`; the browser adapter observes the native HTML media play promise so autoplay rejection exposes Resume instead of a false playing state. Native instances are silenced/released on actual suspension to prevent Expo's automatic foreground/interruption resume; the adapter retains playback position for explicit resume. A future story audio coordinator must add narration, effects, previews, and ducking and replace/handoff this welcome owner without overlapping playback. No recording or background playback is enabled.
- The native profile repository owns its SQLite version, transactions, and parameterized writes. Web preview uses a platform adapter with the same versioned record in localStorage, avoiding SQLite web worker/WASM hosting requirements. Corrupt or future-version data fails visibly instead of being overwritten. Story persistence is still deferred; bundled media stays outside the database.
- Name, Home, Settings, and Story Map asset IDs resolve through literal `require` calls in `src/content/`; authoring provenance is stored beside the bundled files. `src/content/storyCatalog.ts` registers selection metadata independently from English preview text and artwork. Its pure validator checks unique story IDs, real registry references, and metadata. Playable scene graphs and their branch/content validator remain deferred.
- Android fold data will come from a local Expo module using Jetpack WindowManager, with window-relative logical coordinates. The contract currently exists as types only; Android implementation and an empty-feature unsupported-platform fallback are deferred together.

## Routes and content

The root route waits for profile restoration, renders Name on a first launch, and renders personalized Home after a durable save or for a returning profile. Restore failures show an accessible retry. Draft input stays in Name through reflow; persistence stays above the route. A successful save mounts Home immediately and retains only the outgoing decorative Name presentation for a bounded 700 ms fade. Reduced motion removes it immediately; animation completion never controls the save or navigation.

Home's exit dialog and resting presentation remain local UI state. The root route supplies real Story Map and Settings navigation callbacks. Story Map uses `src/layout/storyLibraryGrid.ts` for safe-area-aware landscape sizing and `StoryGridCard.tsx` for stable native story controls in one centered row of three books. The eleven catalog entries occupy four pages (3, 3, 3, 2) without horizontal sliding; top navigation, Previous / Next and a live page count remain outside the vertically scrollable collection. The heading joins the scrollable content in short or enlarged-text windows, which may overflow vertically to preserve readable labels and activation targets. Cards reuse `StoryBookArtwork` with leather spines, exposed page layers, gilt cover boards and the bundled illustrations. One shared 6.4-second Reanimated loop staggers the visible page's floating covers, rocking and contact shadows. Native targets and wrapping parchment captions stay fixed. The loop stops for previews, inactive/backgrounded routes, motion preferences and empty catalogs; other pages are unmounted. Carousel helpers remain unused. Preview selection and session ownership are unchanged by page sizing or reflow.

Selecting a card opens one centered wide parchment modal over a dark scrim, with artwork on the left, story details on the right, one Close control and the existing Read preview excerpt toggle. Underlying actions are disabled and hidden from accessibility while it is open. Page, selected story, reading state and logical focus are retained across reflow and dismissal; hardware Back closes the preview before returning Home. The separate decorative fox and painted lamps retain their existing motion gates, pausing for the popup, route inactivity, backgrounding and reduced-motion preferences. The 6 November fox follow-up enlarges the companion in a protected right lane and adds six locally generated idle sprites through the native image renderer, with readiness/error and static reduced-motion fallbacks. All eleven original illustrations and the landscape backdrop are reused; no runtime dependency, provider or service owner is introduced. The first playable book keeps its session-connected story action; other books retain manuscript previews. Scenes and branches remain engine state rather than Router routes.

For the 3 November floating follow-up, `EXPO_OFFLINE=1 npm run check` passes TypeScript, ESLint, installed Expo dependency validation and all 666 tests across 88 suites. The focused library suite passes 29 tests, including shared/staggered motion, fixed targets and pause gates. Offline dependency validation does not establish current remote metadata; the earlier online lookup failed with network `EACCES`. Dependencies and the lockfile remain unchanged. The preceding static three-book revision passed its production web export. Computer-use could not verify the browser's current URL and stopped before visual acceptance; floating appearance, tall-cover cropping and enlarged native text fitting remain unverified. See [current verification details and prior results](storybook-reference.md). Native phones/tablets, installed offline behavior, TalkBack/VoiceOver, audio, physical folds and performance remain unverified. The fold module remains contract-only.

Browser preview uses platform-specific Home, Name, and Settings web entries to initialize locally served CanvasKit before dynamically loading Skia consumers. Their `SceneGraphicsProvider` supplies route activity to `SceneCanvas.web.tsx`, which probes WebGL, releases hidden canvases, and uses bundled image/SVG scenery when graphics are unavailable or lost. A graphics-specific boundary preserves controls and their state while unrelated errors propagate. Static Home button skins and browser Settings artwork use SVG, reducing context pressure. The book collection uses native views and images, so its web entry directly exports the shared screen without a CanvasKit gate. Native entries keep direct imports and `SceneCanvas` delegates to installed Skia. Both platforms use the same UI and root profile owner; no duplicate browser screen or session owner is introduced. See [browser graphics recovery](web-graphics-recovery.md) for evidence and limitations.

## Build strategy

Use Expo development clients and continuous native generation: `android/` and `ios/` are generated and ignored; future custom native source belongs under `modules/`. Keep app configuration in `app.json`, build profiles in `eas.json`, and exact resolved dependencies in `package-lock.json`. Rebuild development clients after adding native modules or changing native configuration.

Account-backed builds, signing, store identity, icons, and device acceptance checks are separate from this local foundation. No EAS project has been created or linked.

## References

- [Expo project creation](https://docs.expo.dev/get-started/create-a-project/)
- [Expo Reanimated installation](https://docs.expo.dev/versions/latest/sdk/reanimated/)
- [Expo Skia installation](https://docs.expo.dev/versions/latest/sdk/skia/)
- [Expo testing](https://docs.expo.dev/develop/unit-testing/)

The SDK 58 template supplies the framework baseline; native additions must be installed with `npx expo install` against that baseline.
