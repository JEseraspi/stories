# Name page implementation

Landscape-only update, 30 October 2026: Name, Home, Settings, Story Map, and their overlays use landscape compositions. Portrait screen artwork and layout branches have been removed. Earlier verification and portrait-size captures below describe historical revisions; they do not establish acceptance of this landscape conversion. See [landscape policy and verification](landscape-implementation.md).

Validation UX update (23 October 2026): the narrow error strip is replaced by a padded cream feedback card with a decorative indicator and readable live text. Neutral nickname guidance appears before submission. After Start or keyboard submission, the current validation message stays visible while the draft remains invalid and clears as soon as it is corrected. The feedback area reserves two lines at ordinary text sizes to keep the action still; larger text can expand and scroll. Invalid submissions return focus to the field, and drafts are never truncated.

Input validation and saving failures now have separate presentation state. A save failure retains the valid name, leaves the field's normal styling intact, and offers **Try again**; its stale message is hidden during the retry. Web fields expose their invalid state and a stable description link. Native hints include the current guidance, Android/web use live feedback, and iOS explicitly announces errors, including repeated invalid keyboard submissions. Screen-reader behavior on physical devices remains unverified.

Verification for this validation revision: `EXPO_OFFLINE=1 npm run check` passes TypeScript, lint, the installed Expo dependency compatibility check, and 343 tests across 40 suites. The production web export also passes. Chrome checks cover 320 × 740, 390 × 844, 547 × 403, and 1005 × 667: helper/error spacing, stable default-size action placement, focus, retained invalid drafts through resize, accessible description links, correction, and keyboard submission to personalized Home. A 1.5× CSS text-size check confirms expanding feedback and a reachable action; it does not establish native Dynamic Type behavior. Captures and results are in `.artifacts/name-validation-review/`. Native visual, keyboard, safe-area, VoiceOver/TalkBack, and physical-device checks remain unverified for this revision.

Welcome frame update (23 October 2026): the Name artwork now fills the page without cream gutters, an outer gold border, or rounded page corners. The composition uses the full available height, and scene-relative exclusions no longer compensate for the removed border; controls retain their internal safe-area spacing. `EXPO_OFFLINE=1 npm run check` passes all 324 tests across 39 suites, and the production web export passes. Chrome checks at 1005 × 667 and 390 × 844 confirm edge-to-edge scenery, no horizontal overflow, and preserved draft through resize, with no runtime exceptions; evidence is in `.artifacts/welcome-borderless-review/`. Native visual, keyboard, safe-area, and device checks remain unverified for this styling change.

22 October music revision: Name and Home now use the original acoustic-piano-and-strings instrumental. The visible text label is removed; the small speaker icon sits in a bottom-right safe-area dock outside the scrollable form and inside keyboard avoidance. The 48-unit touch target, screen-reader labels, on/off state, focus ring, and preparation cancellation remain available. See [current music delivery](audio/name-home-music.md); the earlier music-box/control-placement record below is superseded.

Firefly update (22 October 2026): Name and Home share seeded scenery scatter, independently curved eight-second flights, soft staggered pulses, and three visual depths. Distant lights are smaller and fainter with shorter drift; nearby lights have larger soft halos and draw in front of the characters. The candidate budget increases to 64 with fewer lights in small or crowded areas. Full flight and glow bounds exclude measured branding, the native form, lanterns, and the fox's face. Reduced motion keeps steady lights, and existing activity gates stop the clocks. This revision adds no raster assets or dependencies.

Scene-relative exclusions now refresh explicitly after reflow, including position-only changes that web `onLayout` misses. The shared measurement hook waits for layout to settle and rejects stale callbacks. Fireflies remain suppressed until current measurements are ready; the form and draft stay mounted throughout.

The complete source check passes with `EXPO_OFFLINE=1` (323 tests across 38 suites); installed Expo dependency metadata reports compatible versions. Production web and Android/iOS Hermes exports pass. These exports do not establish installed native behavior: native visual quality, TalkBack/VoiceOver, keyboard/safe-area handling, and device frame pacing remain unverified for this revision.

Welcome music integration (21 October 2026): Name and Home share one bundled original music-box cue and playback owner above Router. A native Play/Mute/Resume control sits below Start; successful saving and responsive reflow retain playback position. The earlier missing-provider and optional-callback issues are resolved. Current full checks pass 274 tests across 32 suites with `EXPO_OFFLINE=1`; see [music delivery and verification](audio/name-home-music.md). Native audio/device acceptance remains unverified.

## Current reference revision — 21 October 2026

The Name textbox is now static: its idle shimmer, pulsing halo, touch glow, and typing/focus sparkles have been removed, along with their animation hooks and props. Focus and validation use immediate border colors while native text editing, refs, and callbacks retain their existing behavior. All four input tests and the Expo dependency compatibility check pass. Full validation currently encounters unrelated welcome-music integration errors: the missing `WelcomeMusicProvider` import blocks TypeScript, lint, and the welcome-flow test suite; `WelcomePresentation` also forwards an optional callback incompatibly with exact optional property types. The other 26 test suites pass (247 tests). This scoped revision has no new browser or native-device visual verification.

The caped fox now has a soft warm cast shadow on the wooden deck and darker contact shadows directly beneath its seated body and paws. These use the sprite's actual normalized footprint and remain outside all character animation transforms. The shared effect also grounds Home's fox and owl. `npm run check` passes all 250 tests across 27 suites, and the production web export passes. Chrome captures at 390 × 844, 320 × 740, and 1280 × 800 confirm the shadows in compact/wide compositions; both pages stay static under reduced motion, saving still reaches Home, and no browser runtime exceptions occurred. Evidence is in `.artifacts/character-grounding-review/`. Native shadow appearance and device performance remain unverified.

The rounded gold frame now retains the full treehouse illustration. The native form overlays the wooden deck with cream live headings, a centered pill-shaped input, and a gold Start button with a trailing chevron. The separate cream card is removed. Wide windows place the same form beside the scenery. The logo uses an explicit measured display height so its source pixels cannot push controls outside the phone viewport. Name validation, serialized saving, draft preservation, and accessible native controls retain their existing owners.

New aligned caped fox idle/welcome poses and a transparent gold logo bring the composition closer to the supplied Name sample. The original uncapped eyelid texture is not applied to the new fox. Exact prompts, hashes, alpha bounds, anchors, and production review are in `assets/name/reference-v2-production.json`. These three textures add about 18 MiB decoded before renderer overhead. This is a generated interpretation of the reference, not a pixel reproduction; the environment artwork remains the existing approved plates.

The door now uses hinged perspective with an arched wooden rim, visible free-edge thickness, angle shading, and a local cast shadow. It remains a 2.5D painted prop. Clouds reserve their complete sprite and drift envelope inside the visible source sky: no polygon or form-band clipping slices the shape. Star glows blink smoothly at staggered phases, with occasional short glowing asteroid trails and quiet intervals. Measured brand exclusions, lantern gutters, and source sky bounds keep effects clear of text and the foreground; crowded sky areas suppress accents.

The yellow Start my story button continuously loops its golden bloom and ten small outward light motes, just like Home's Play game button, without requiring hover/focus. The border, label, icon, native target, and button geometry remain fixed. Busy/disabled state, inactivity, reduced motion, or unmount stop the motion. Reduced motion keeps a steady glow without particles, static stars/scenery, and a settled open door. Saving and navigation never wait on animation completion.

The continuous Name loop passed `npm run check` (250 tests, 27 suites) and web export. Production Chrome at 390 × 844 confirmed visible idle light animation without hover (7,403 changed pixels around the button), fixed control geometry, preserved draft through resize, static reduced-motion full frames, and saving to personalized Home. No runtime exceptions occurred. Evidence is in `.artifacts/name-loop-review/`; native visual/device verification remains pending.

`npm run check` passes TypeScript, lint, Expo dependency compatibility, and 243 tests across 27 suites. Coverage includes bounded particle/sky paths, complete cloud travel, door perspective/hinge/thickness, native control geometry, measured logo height, profile behavior, reflow, and cancellation. Android/iOS Hermes and web exports pass. Current production Chrome captures and interaction results are in `.artifacts/name-reference-review/`; older directories below describe superseded designs. Native GPU appearance, keyboard/safe-area behavior, TalkBack/VoiceOver, installed offline operation, texture memory, and device frame pacing remain unverified.

The final Chrome run at 390 × 844 placed the field at y628–688 and the single-line, 68-unit Start target at y706–774. Settled captures changed 6,302 pixels around the active hover lights and 567 pixels in an isolated sky region. Reduced-motion full frames changed zero pixels. Wide/small resizing preserved the draft, saving reached personalized Home, and there were no runtime exceptions. Clouds and the door's open rim/free edge were also visually inspected in phone and wide compositions.

## Earlier implementation record

The following describes earlier revisions; the reference revision above defines current visual behavior.

Implemented on 21 October 2026 from the Name section and embedded design samples in `Bedtime_Story_UX_Proposal (1).docx`, using the create-story-assets, imagegen, and animate-story-scene skills. The source proposal and `techstack.md` have not been changed.

## Behavior and boundaries

- First launch opens Name after local profile restoration. A returning profile opens Home with its saved nickname.
- The native text field accepts 1–24 grapheme clusters, including accents, spaces, apostrophes, hyphens, and emoji. `unicode-segmenter/grapheme` counts consistently on Hermes and web. Outer whitespace is trimmed at submission; invalid input stays editable. No UTF-16 `maxLength` truncates the draft.
- Blank input says “Let’s add your name”; more than 24 visible characters says “Try a shorter nickname”. Controls, line breaks, unpaired surrogates, and invisible-only names are rejected. Errors use live native text without warning sounds.
- Start and keyboard submit share a synchronous in-flight guard. The root profile coordinator serializes writes and deduplicates a pending save. Failed saving keeps the input and offers retry; Home is published only after persistence succeeds.
- `ProfileProvider` lives in `AppProviders` above Router. The native repository lazily initializes the versioned `moonlit-tales-profile.db` SQLite file and updates one bound profile record in a transaction. Browser preview stores the same record under `moonlit-tales.child-profile` in localStorage. Corrupt/future records produce a restore error and are preserved.
- The Name form owns draft text, focus, and validation display. Scene clocks and transition state are visual only. No story progress, engine, narration, or account is added.
- A scrollable, safe-area-aware form uses keyboard avoidance on iOS and resize/scroll behavior on Android, without replacing the input on rotation. Landscape controls sit to the right of the scenery. The input is at least 60 logical units high and the action at least 68. Larger text may scroll. A held Start press moved by reflow requires a fresh tap.

## Artwork and motion

Composition `name.treehouse` uses three new bundled raster layers: compact and wide treehouse plates plus an alpha door leaf. It reuses Home's original fox idle, closed-eye source, raised-paw pose, and lantern. Full generation prompts, source document/image hashes, dimensions, alpha bounds, pivots, and crop anchors are in [asset handoff](name-assets.md) and `assets/name/production.json`.

The door opens once in 1,200 ms using a hinge projection. The fox crossfades to the actual raised-paw pose and holds it for 1,500 ms, then breathes/blinks. On the user's request for clearly visible animation, the Name page now uses 3.8% grounded breathing, a 1.8° torso lean, and an intentional recurring raised-paw invitation within a twelve-second idle cycle. This reuses the real greeting pose rather than claiming a multi-frame articulated wave. The initial arrival still runs once; the recurring invitation waits 7.2 seconds after its idle clock starts, including after foreground return.

Lanterns swing about 6.9° each way over eight seconds with a stronger soft glow. Their raised anchors keep the larger arc away from the live title. Fourteen golden fireflies follow bounded figure-eight paths with short dim trails and four star glints. Clouds drift within the painted sky opening, with a separate transparent mist bank in the right side of the valley. The effects clip to the measured space between the native brand and form and disappear from very short scenery gaps. The Start button uses the shared soft hover/focus glow with a fixed label and activation area. No flashing or camera movement is added.

The compact cover transform aligns the painted deck with the measured fox baseline and crops decorative scenery to preserve that grounding. No new raster files or dependencies were needed for the stronger motion; the existing cloud sprite is reused.

The native `NameInput` has an idle perimeter shimmer; focus and typing create a stronger gold halo and three brief edge sparkles, while touch adds a warm glow. Its text, caret, and native focus rectangle never transform. The shared gold/violet/teal `HomeButton` stays still; hover or keyboard focus adds a stationary soft golden glow with a 160 ms fade in and 220 ms fade out. Its trim, icon, and visual geometry stay fixed, with no repeating button animation. Busy/disabled controls clear the effect and reject activation; reduced motion applies the glow immediately. Reflow cancels a held press while retaining current focus/hover state. The earlier button motion captures below describe previous designs.

The final stationary-glow revision passed `npm run check` (202 tests across 21 suites) and web/Android/iOS exports. Production Chrome at 390 × 844 confirmed identical idle and settled-hover button crops over time, 8,358 changed pixels when the glow appeared, unchanged hover/press geometry, immediate activation, pointer-exit cleanup, and stationary reduced-motion feedback. No browser runtime exceptions occurred. Captures and results are in `.artifacts/button-hover-review/`. Native glow appearance and device performance remain unverified.

Start produces a 600 ms pose dip and three small stars from the measured button anchor. A successful save shows Home immediately under a 700 ms outgoing Name fade, preserving the visual feedback without waiting on an animation callback. The outgoing form is removed from accessibility and pointer interaction. Reduced motion or backgrounding cancels active visual work and settles static; reflow/foreground return does not repeat a consumed greeting or submission.

Scenic layers have no touch targets or baked functional text. The cream panel, live labels, text input, and gold button are native components. Web entries load CanvasKit from the app's own public directory. No remote runtime assets or services are introduced.

## Verification

Automated coverage includes grapheme boundaries, validation/input retention, profile restoration, duplicate-save suppression, failed-save retry, future/corrupt-data preservation, SQL rollback, saved-before-Home publication, draft preservation through reflow, moved presses, scene geometry, and cancellation/reduced-motion behavior. Native repository SQL is exercised through Node's in-memory SQLite adapter; that does not verify Expo's installed native bridge.

Headless Chrome 155 checks at 390×844 and 1280×800 exercised Skia rendering, blank/long-name validation, resize with an entered nickname, a simulated localStorage write failure, successful retry, personalized Home, and restoration after reload. Reduced motion left Start usable. Screenshots and the check report are in the ignored `.artifacts/name-review/` directory. At 390×844 the input was at y609–669 and Start at y695–763, within the viewport.

Final verification on 21 October 2026:

| Check | Result |
| --- | --- |
| `npm run check` | Passed after control-animation refinement: TypeScript, lint, Expo dependency compatibility, 195 tests in 21 suites |
| `npm run doctor` | Passed: 20/20 checks |
| `npm run bundle:check` | Passed: Android/iOS Hermes and web exports; local CanvasKit included |
| Browser flow | Passed at 390×844 and 1280×800 with no runtime exceptions |
| Asset integrity | All three Name hashes/dimensions and the dependency lockfile verified |
| Installed native binaries/devices | Not tested |

The visible-motion refinement also passed a frame comparison in Headless Chrome 155. Over 1.8 seconds, 22,986 pixels changed in the fox region, 1,233 in the lantern region, and 6,829 in the scenery region; the sampled title and input regions changed zero pixels. With reduced motion enabled, two full-viewport frames 1.4 seconds apart changed zero pixels, and saving still reached personalized Home. These are browser visual checks, not frame-rate measurements. Phone/wide captures, a sampled `.webm` preview, and the result record are in ignored `.artifacts/name-motion-review/`.

Control tests cover native input ref/value preservation, immediate forwarded focus/edit/submit callbacks, cancellation on blur/reflow/motion/editable changes, hover versus touch, native button bounds, midpress busy/disabled/reduced-motion changes, and cancellation of moved targets. Browser interaction captures and a sampled control video are in ignored `.artifacts/control-motion-review/`; they verify actual focus/typing/press feedback and geometry independently of the Reanimated test mock.

The control browser check passed against the production web export at 390×844 with no runtime exceptions. Input and button edge samples changed 1,226 and 1,614 pixels during idle animation. During a press, the button artwork changed from 298 to 283.1 logical units wide while the native target stayed fixed; focusing and typing preserved the native input rectangle and value. Button release immediately showed validation. With reduced motion enabled, two full frames were identical, focus/press styling remained usable, and saving reached personalized Home. The production export was used to keep Expo's separate development overlay out of the frame comparison. Native keyboard, screen-reader and rendering acceptance remain pending.

The network-dependent checks and Hermes compiler completed outside the restricted sandbox after its network/executable permissions prevented initial attempts. TypeScript/Jest/browser/export checks do not establish native-device acceptance.

## Remaining checks and media

- Android/iOS keyboard behavior, TalkBack/VoiceOver, larger accessibility text, safe-area changes, short split windows, and installed-build process recreation need device verification.
- The new generated assets passed local style/alpha review. Final art approval, native pose/door fidelity, fade frame pacing, texture memory, and performance still need review on baseline devices. One active Name asset set with the reused cloud sprite decodes to approximately 42 MiB before renderer overhead; transitions briefly retain both Name and Home.
- No narration clips or pronunciation-preview recording was supplied/produced for this request. The Name page does not expose a nonfunctional audio preview or substitute runtime speech. The recorded “little explorer” fallback and caregiver pronunciation preview remain pending an audio production/integration task.
- Caregiver name editing remains part of the deferred Settings flow; the profile storage operation updates the nickname independently of future story data.
- Airplane-mode operation in an installed release-like build remains unverified. Fold detection is still a contract-only placeholder; responsive width/height is not hinge detection.
