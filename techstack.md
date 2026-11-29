# Moonlit Tales — Technology Stack and Implementation Plan

Updated: 17 October 2026  
Based on: `Bedtime_Story_UX_Proposal_Updated.docx`, dated 16 October 2026  
Status: Recommended architecture and implementation specification. No application build or device performance results are claimed in this document.

## 1. Recommended approach

Build the game with **Claude Code, Expo, React Native, TypeScript, Reanimated, and React Native Skia**. Use bundled story content and narration, with SQLite for local progress.

This suits the proposal: an illustrated bedtime story game for children ages 4–7, with gentle interactions, branching stories, layered scenery, and subtly animated characters. One application codebase should cover Android phones and tablets, iPhone, iPad, and Android foldables, in portrait, landscape, and resized windows.

The proposed animation system can support the UX effects: stars and halos, flowing water, drifting clouds, blinking and breathing, character reactions, button feedback, and scene transitions. Character acting requires suitable poses or animation frames; code cannot recover a convincing wave or star-lifting movement from a single flattened illustration.

Treat the visual style as **2.5D**: painted environments and pre-rendered characters with a 3D appearance, arranged in animated layers. Real-time 3D models, skeletal animation, and a freely moving camera are outside this first implementation.

### What “implement in Claude alone” means

- Use **Claude Code as the coding assistant** to create files, implement native modules, run checks, and help manage builds. The official Expo plugin supplies Expo guidance and integration. [Claude Code and Expo][claude-expo]
- Expo and React Native run the app; Claude does not replace the mobile runtime, build system, signing accounts, or physical device testing.
- Existing artwork and audio can be supplied to Claude Code. Scenario AI remains an optional asset creation step, consistent with the earlier art workflow; it is not the game engine.
- The shipped offline game needs **no Claude API, player Claude account, or backend**. Story branches are authored content, not live AI responses.
- Ordinary Claude chat can help draft code or a browser prototype. Use Claude Code with a project and development builds for the native product described here.

## 2. Technology decisions

| Layer | Recommendation | Role in this game |
| --- | --- | --- |
| Coding workflow | Claude Code + official Expo plugin + Git | Implement features in small, reviewable changes; keep source, content, and dependency history. |
| App framework | Expo + React Native + TypeScript | Shared mobile screens, native controls, platform services, and typed game logic. |
| Navigation | Expo Router | Name entry, Home, Story map, Settings, Story player, and Goodnight routes. Keep scene progression inside the story engine. |
| Story engine | JSON content + a pure TypeScript state machine | Control branches, interaction guards, checkpoints, and completion independently of screen layout. |
| App state | Root-level React provider and reducer | Own the active session above route and layout components. A separate state library is unnecessary initially. |
| UI animation | `react-native-reanimated` + `react-native-worklets` | Press feedback, transforms, fades, breathing, halos, and animation timing. |
| Scene rendering | Expo-compatible `@shopify/react-native-skia` | Layered scene drawing, clipped water effects, reflections, glows, sprites, and restrained particles. Include from the first scene prototype. |
| Narration and sound | `expo-audio` | Local narration, music, choice previews, effects, and coordinated playback. |
| Local data | `expo-sqlite` | Profile, preferences, independent story bookmarks, and completion records. |
| Bundled assets | Static asset registry; `expo-asset` where needed | Resolve approved artwork, fonts, and audio by stable content IDs. |
| Adaptive layout | `useWindowDimensions`, native layout measurement, `react-native-safe-area-context` | Respond to available width, height, font scale, keyboard, and safe areas. |
| Fold information | Local Expo native module using Android Jetpack WindowManager | Report separating folds, hinge bounds, orientation, and occlusion to the layout adapter. |
| Build and distribution | `expo-dev-client` + EAS Build | Native development builds, internal testing, and release binaries. |
| Verification | TypeScript, Expo linting, Jest/`jest-expo`, React Native Testing Library | Test branching, saves, lifecycle behavior, and accessible controls. Verify rendered effects on devices. |

Use React Native components for text, buttons, text fields, sliders, and accessible interaction. Use Skia for the illustrated scene. Avoid drawing the entire interface into a canvas: reading, focus, text scaling, and screen reader support should remain native.

### Dependency compatibility

The official Expo documentation checked for this guide recommends an **SDK 58 development-build project**, Reanimated **4.7.1**, and Skia **2.14.0** under the package name `@shopify/react-native-skia`. Install native dependencies with `npx expo install` so versions match the chosen SDK. [Expo setup][expo-project] · [Reanimated installation][expo-reanimated] · [Skia installation][expo-skia]

Use the [Skia v2 documentation][skia-v2] with this package. Do not mix examples or imports from another Skia major version into the project. Commit the lockfile, keep React and React Native aligned with Expo, and verify compatibility again when implementation starts. The version numbers above are a dated starting point, not an instruction to upgrade an existing project blindly.

## 3. First-release scope

Implement one local child profile, five main screens, three independently saved stories, and four core scenes per story. All three stories are available from the start.

| Story | Core scenes | Interactions |
| --- | --- | --- |
| Moon Forest | Lantern gate → Whispering pond → Star clearing → Cozy forest den | Choose a lantern color; help a lost star; carry it or ask the owl; tuck in the fox. |
| Cloud Garden | Cloud bridge → Sleepy flower patch → Moonlight fountain → Cloud nest | Choose a path; close flower petals; choose a lullaby instrument; place a blanket. |
| Sleepy Sea | Twilight beach → Glowing reef → Turtle lagoon → Shell cottage | Choose a shell; tap reef lights; help a turtle; dim the lantern. |

Target gentle sessions of approximately 5–8 minutes and validate that pacing with families. Branches should rejoin the peaceful story path. Include no failure state, lives, speed requirement, ranking, or automatic next-story launch.

| Screen or flow | Implementation requirements |
| --- | --- |
| Name entry | Accept 1–24 visible characters, including accented letters, spaces, hyphens, and apostrophes. Count grapheme clusters, trim outer spaces, reject blank input, and retain invalid input for editing. Keep the keyboard from covering the action. |
| Home | Play game always opens the map. Returning users start here. Welcome and ambient effects should not delay navigation. |
| Story map and preview | Show Ready to play, In progress, and Finished with text and distinct symbols. Use four progress beads. Offer Continue and confirmed Start again for unfinished stories; retain the completion badge during replay. |
| Story player | Show short narrative text, Pause, Replay narration, and reachable choices or Continue. Offer Show choices early. Optional scene taps always have a large control alternative. |
| Settings | Voice previews, separate sound levels and mute, reading mode, captions, spoken choice help, larger text, Gentle motion, and bedtime reminder. Return to the originating screen or paused story. |
| Pause | Continue story, Story map, and Settings. Save before leaving the player. |
| Goodnight | Confirm early exit, save, fade sound, and show a quiet resting screen with a caregiver return control. Do not programmatically close the operating system app. |
| Grown-up settings | Accessible caregiver gate for profile edits and data management; separately confirm deletion. Editing a nickname must not reset progress. The gate prevents accidental access, not proven age verification. |

Ship English first. Keep strings and narration IDs ready for Filipino in a later release. Hide unavailable languages and downloads rather than displaying controls that do nothing. Bundle the initial stories; account sync, remote narration, purchases, and downloadable story packs are later scope.

## 4. Architecture and project organization

The story engine is the source of truth. A layout change changes the presentation of a scene; it never starts a new scene or story session.

| Proposed path | Responsibility |
| --- | --- |
| `src/app/` | Expo Router routes and root providers. Use the generated project's route convention consistently. |
| `src/game/` | Story types, reducer, event guards, command runner, and content validation. |
| `src/content/stories/` | Versioned story JSON, branch definitions, and scene ordering. |
| `src/content/locales/` | UI strings, narration text, and choice labels by language. |
| `src/scenes/` | Skia renderer, scene compositions, character layers, effects, and hit-area mapping. |
| `src/ui/` | Native reading panels, buttons, choices, dialogs, and accessibility behavior. |
| `src/layout/` | Window measurements, compact/wide arrangements, fold regions, and crop calculations. |
| `src/services/` | Audio coordinator, SQLite repository, asset registry, and lifecycle handling. |
| `modules/fold-layout/` | Android fold information module, TypeScript interface, and unsupported-platform fallback. |
| `assets/` | Background layers, character frames, objects, masks, fonts, music, narration, and effects. |
| `tests/` | Story, persistence, and component behavior tests. |

Keep the state machine pure: it accepts a state and an event, then produces a state proposal and commands. A coordinator executes saving, playback, and resource loading, and dispatches their results. Components must not independently write progress or start narration whenever they mount.

Maintain three distinct kinds of state:

1. **Persistent progress:** profile, choices, completed core scenes, bookmarks, and completion badges.
2. **Session state:** narration position, paused phase, active preview, focused logical control, and bedtime timer.
3. **Visual state:** particle positions, blink clock, glow intensity, and layout measurements.

Do not write animation frames to SQLite or rerender React on every frame. Keep active audio and the story provider above the compact/wide renderer so a renderer replacement cannot restart speech.

## 5. Story content model

Use stable story, core-scene, interaction-slot, asset, and narration IDs. Each core scene can contain branch-specific reactions without adding extra progress beads. Store actual text separately from scene structure so localization does not change game logic.

The following is an illustrative scene contract for Moon Forest's third core scene. The referenced assets and text must be authored; this example is not a complete story pack.

```json
{
  "schemaVersion": 1,
  "contentVersion": 1,
  "storyId": "moon-forest",
  "sceneId": "star-clearing",
  "coreSceneNumber": 3,
  "compositionId": "moon-forest.star-clearing",
  "narrationId": "moon-forest.star-clearing.intro",
  "textKey": "moonForest.starClearing.intro",
  "choiceSlotId": "star-guide",
  "choices": [
    {
      "id": "carry-star",
      "labelKey": "choices.carryStar",
      "spokenLabelId": "choices.carryStar",
      "result": {
        "setFlags": { "starGuide": "fox" },
        "reactionId": "fox.lift-star",
        "narrationId": "moon-forest.star-clearing.carry",
        "nextSceneId": "cozy-forest-den"
      }
    },
    {
      "id": "ask-owl",
      "labelKey": "choices.askOwl",
      "spokenLabelId": "choices.askOwl",
      "result": {
        "setFlags": { "starGuide": "owl" },
        "reactionId": "owl.guide-path",
        "narrationId": "moon-forest.star-clearing.owl",
        "nextSceneId": "cozy-forest-den"
      }
    }
  ]
}
```

The content validator should reject duplicate IDs, missing assets or text, broken scene links, unreachable endings, unsupported actions, and branches with no route to completion. Keep any conditions declarative and allowlisted; do not evaluate executable strings from JSON.

Map asset IDs to explicit imports or literal `require` calls in a registry. Story JSON should not construct arbitrary local file paths at runtime. Bundle every asset required by the initial stories and verify offline behavior using an installed release-like build. [Expo assets][expo-assets]

## 6. Gameplay state, saving, and recovery

| State | Allowed behavior and transition |
| --- | --- |
| `loading` | Resolve scene assets and checkpoint. Keep stable controls. Continue to narration or the restored phase; fail into a recoverable error. |
| `narrating` | Play the appropriate sentence, then expose input or Next. Show choices can stop introductory playback and reveal input early. Read together skips automatic narration and exposes the reading/input state with speech paused. |
| `awaiting_input` | Preview a choice or accept one guarded selection. Optional scenic taps and their button alternatives dispatch the same event. |
| `committing` | Serialize the selected action, save the branch and checkpoint, and reject further selections until success or a recoverable save error. |
| `feedback` | Present one short reaction, then its spoken response. Record semantic progress through feedback so recovery does not reapply the choice. |
| `ready_next` | Wait for the child's Next action. Save the destination before beginning its transition. |
| `paused` | Retain the underlying phase and audio position. Resume explicitly; Settings return stays paused. |
| `complete` | Record completion when the final scene is reached, as specified in the UX proposal; present its peaceful ending and the map/Goodnight actions. |
| `error` | Retain the last valid checkpoint. Offer Retry and Story map without clearing progress. |

### Persistence rules

- Store profile, settings, story progress, and checkpoint schema versions in SQLite. Keep media files outside the database. SQLite data persists across app restarts. [Expo SQLite][expo-sqlite]
- Save each story independently. Separate its historical completion badge from its current replay bookmark.
- Commit the selected choice, resulting flags, and checkpoint in one transaction before performing the reaction or navigating.
- Use a uniqueness key such as `(runId, sceneId, choiceSlotId)` plus an expected checkpoint revision. A second tap must not select a different branch or produce a second save, even if it has a new UI event ID.
- Serialize writes so a late narration-position update cannot overwrite a newer branch checkpoint. Reject stale audio callbacks with the active scene/playback token.
- Persist after choices, at scene boundaries, on pause/navigation, and periodically during narration. An initial two-second narration checkpoint interval is a tuning proposal, not a tested requirement. Do not depend only on an app-background callback.
- Store the narration clip and sentence ID, playback position, active phase, and reaction-delivery state. After process recreation, offer Resume at the saved position or start of the current sentence; do not skip unheard narration or replay a completed reaction.
- Keep a schema migration path and the prior valid checkpoint if an update fails. For incompatible content changes, explicitly map old scene IDs or restore the last compatible boundary.

Example checkpoint fields:

```json
{
  "schemaVersion": 1,
  "contentVersion": 1,
  "revision": 7,
  "storyId": "moon-forest",
  "runId": "example-run-01",
  "sceneId": "star-clearing",
  "phase": "ready_next",
  "completedCoreSceneIds": ["lantern-gate", "whispering-pond"],
  "choices": { "star-clearing:star-guide": "ask-owl" },
  "flags": { "starGuide": "owl" },
  "reactionStatus": "finished",
  "nextSceneId": "cozy-forest-den",
  "audio": {
    "clipId": "moon-forest.star-clearing.owl",
    "sentenceIndex": 0,
    "positionMs": 4200,
    "finished": true
  },
  "readMode": "read_to_me",
  "locale": "en",
  "voiceId": "warm-1",
  "paused": true,
  "bedtime": { "limitMs": 600000, "elapsedActiveMs": 180000 }
}
```

This sample represents a completed reaction awaiting Next; the third progress bead is committed when leaving that core scene. At the final-scene entry checkpoint, commit the final completion state once. Keep that rule consistent between the map, saved data, and player.

Replay narration only plays speech. It must not rerun a choice, increment a bead, repeat a completion flourish, or navigate. Cancel unfinished presses when the layout moves their targets and require a fresh tap after reflow.

## 7. Animation implementation

Use shared motion tokens rather than screen-specific timing constants. Reanimated supports duration, easing, and reduced-motion-aware timing; Skia supplies the scene drawing surface. The implementations below are design recommendations to validate in the first working scene. [Reanimated timing][reanimated-timing] · [Skia v2][skia-v2]

| UX effect | Implementation and assets | Timing from the proposal |
| --- | --- | --- |
| Main action halo | Animate opacity/intensity of a separate glow layer. Keep label contrast and hit area fixed. | 4-second cycle. |
| Drifting clouds | Translate separate distant layers, with overlapping edges for a seamless loop. | 20–30-second loops. |
| Waterfall and water shimmer | Clip scrolling water textures and subtle displacement to water masks; use a separate low-opacity reflection layer. Start with texture movement, then add a shader only if needed. | Slow overall 20–30-second loop; tune local flow for continuity. |
| Stars, fireflies, lanterns | Small bounded particle paths, soft opacity changes, and slight lantern rotation around authored pivots. Keep particles outside reading/control regions. | Firefly/lantern loops of 6–10 seconds, staggered. |
| Fox and owl breathing | Small torso or body-layer scale/translation around a fixed base. Avoid enlarging the entire scene or shifting feet. | 4–6-second cycles. |
| Character blinking | Swap aligned open, partial, and closed-eye frames or eye overlays; vary idle timing per character. | A blink every 5–9 seconds. Blink-frame duration is an art-tuning decision. |
| Touch feedback | Animate the visual child of a stable native button; scale to 0.97, then return without overshoot. | 100 ms press; 180 ms return. |
| Scene transition | Preload the destination, save progress, and crossfade two scene layers. Temporarily guard navigation. | 600–800 ms, triggered by Next. |
| Name entry arrival | Separate door and fox layers; play door-open and welcome poses once per entry, then idle. | Door opens over approximately 900 ms. |
| Start my story | Fox nod poses, a few star particles, then a fade to Home. Preserve entered text until navigation. | Short sequence; tune with the supplied frames. |
| Map selection/completion | Small medallion lift, fixed progress beads, and one recorded completion flourish. | Brief event feedback; no repeating reward burst. |
| Carry star / Ask owl | Authored fox lift poses or owl turn/gesture frames; synchronize the response narration after the reaction. | Approximately 1–2 seconds per reaction. |
| Settings and Goodnight | Stable focus border and slider values; voice preview light follows actual playback. Fade music and soften lanterns on Goodnight. | One response per action; no bounce. |

Use ease-in/ease-out for halos, linear drift for scenery, and short ease-out for presses. Permit one main attention cue at a time and reduce ambient activity during narration. Do not flash, shake the camera, cover choices with particles, or make an animation completion callback the only way to advance gameplay.

### Reduced motion and performance

Compute one effective motion setting: motion is enabled only when Gentle motion is on **and** the operating system does not request reduced motion. With motion disabled, use static scenery and glows, stable character poses, and immediate or brief nonmoving state changes. Every interaction and branch must still work.

Stop animation clocks for unmounted or hidden scenes and while the app is inactive. Share clocks where possible; vary offsets rather than creating many independent JavaScript timers. Keep shader bounds small, cap particles, and avoid full-screen blur layers.

Aim for smooth 60 fps interaction on the selected baseline devices, then measure a release-like build. This is a performance target, not a guarantee. If it is missed, reduce particles, blur, texture size, and shader complexity before compromising readable text or responsive controls. Keep a static-water fallback.

## 8. Art and audio asset requirements

A flattened UX mockup establishes the look but is not a complete animation asset pack. Claude Code can assemble, position, and animate supplied assets; obtain missing layers and poses before promising the same visual finish.

| Asset group | Required preparation |
| --- | --- |
| Environments | Separate sky, distant scenery, water, midground, foreground, and decorative layers. Provide sufficient extension for wide crops. |
| Characters | Consistent reference sheet; transparent idle, blink, wave, nod, lift, look, and guide poses as required. Align canvas size, baseline, and pivot across frames. |
| Interactive objects | Separate lanterns, stars, blankets, shells, flowers, and other tappable props; include selected/completed appearances. |
| Effects | Water and glow masks, repeatable water texture, reflection layer, small particle sprites, and bounded particle zones. |
| Composition metadata | Design coordinates, layer order, character protected bounds, object anchors, safe crop regions, and compact/wide arrangements. |
| Interface | Reusable panel/button materials and icons. Render functional labels as native live text, never baked into art. |
| Narration | Sentence-level clips for each supported voice, plus choice labels, responses, previews, and generic name fallback lines. |
| Sound | Quiet looping ambience, music, and brief effects with consistent levels and clean loop boundaries. |

Use transparent PNGs for character frames and masks initially; optimize other formats only after checking visual and runtime support. Size images for their largest intended on-screen use and load only the current scene plus the next scene's needed assets. Compressed file size is not texture memory: an uncompressed 2048 × 2048 RGBA image alone is about 16 MiB.

For detailed acting, prefer supplied frame sequences or separate articulated parts. Small transforms can create breathing or a nod, but a single idle image cannot convincingly perform every action. Scenario AI can supply candidate images; continuity, frame alignment, transparency, and final motion still need visual review.

## 9. Adaptive layouts: phones, tablets, and foldables

Measure the **current app window**, not the device model or its full physical display. `useWindowDimensions` updates when size or font scale changes. Combine it with safe-area insets, measured panel sizes, keyboard space, and available height. [React Native window dimensions][rn-window]

Enable tablet support and avoid an orientation lock in the native app configuration. Merge these values into the existing Expo config and rebuild; do not discard its other fields. Keep iPad multitasking enabled. [Expo app configuration][expo-config]

```json
{
  "expo": {
    "orientation": "default",
    "ios": {
      "supportsTablet": true,
      "requireFullScreen": false
    }
  }
}
```

| Available space | Layout rule |
| --- | --- |
| Compact Android window: below 600 dp wide | Scene above the reading panel. Stack choices when labels do not fit comfortably. |
| Medium Android window: 600–839 dp wide | Larger scene with a centered readable panel. Pair choices only if text and touch targets fit. |
| Expanded Android window: 840 dp and wider | Prefer scene and reading panes side by side when height and text allow. Start near 60/40 and cap the reading pane near 480 logical units. |
| iPhone/iPad windows | Apply the same content-fit strategy using Apple points. Treat the numeric thresholds as app design starting points, not Apple platform rules. |
| Short window or large text | Let the reading panel scroll, preserve reachable navigation, and switch composition when necessary. Do not shrink text to force a fit. |

Use at least 56 × 56 logical-unit touch areas and approximately 12 units between targets as the proposal's starting targets. A button's artwork may compress on press; its touch bounds remain stable. Keep body-text contrast at least 4.5:1 and verify it at the brightest point of every glow.

### Fold posture adapter

Window width alone cannot identify a hinge. Create a small Android native adapter around Jetpack WindowManager and expose folding features to JavaScript. Its contract should include window-relative bounds, `orientation`, `state`, `isSeparating`, and `occlusionType`. Convert native physical coordinates to the same logical coordinate system as React Native layout. [Android fold information][android-folds] · [Expo custom native code][expo-native]

| Fold state | Placement |
| --- | --- |
| Closed/outer display | Fit the available window, usually compact. Preserve the current session. |
| Open and flat | Fit the larger window, while still respecting any separating or occluded region. |
| Book posture | Scene in one usable region; reading and choices in the other. Add space beside the fold. |
| Tabletop posture | Scene above the fold; reading and choices below. Mirror required scene taps as lower-pane buttons. |
| Insufficient space or multiple hinges | Use a complete compact composition in the largest suitable unobstructed region. |
| Missing fold information | Use ordinary responsive layout; do not infer a safe hinge location from a guessed device model. Verify this fallback on supported devices. |

Subscribe and unsubscribe with the Android activity lifecycle, send an initial snapshot, and update on window changes. Return an empty folding-feature list on platforms without this capability. Use a development build for this module; stock Expo Go cannot contain custom native code.

Keep a shared scene-to-screen transform for art anchors and touch bounds. Crop decorative scenery only, preserve important faces and interactive props, and keep equivalent actions available in the reading pane. Rotation, folding, or resizing must preserve the story/scene IDs, selected branch, completed interaction, audio clip/position, reading mode, pause state, reminder time, preview, and logical focus.

## 10. Narration, settings, and lifecycle

Use one audio coordinator with separate narration, music, and effects channels. Prevent overlapping narrator or voice-preview clips. Lower music under speech and restore it smoothly afterward. Respect mute settings immediately.

| Situation | Required behavior |
| --- | --- |
| Read to me | Narrate, then wait for input or Next. Never advance a scene on a timer. |
| Read together | Start with narration paused and reading/input controls available; play only when requested. |
| Spoken choice help | First tap previews the label, second tap confirms. Keep the rule consistent. Under a screen reader, use standard accessible activation and spoken labels rather than adding an extra custom double-tap requirement. |
| Voice change | Stop an existing preview before starting another; switch story narration at the next sentence. |
| Language change | Apply UI text and available narration together at a scene boundary. If the requested pack is unavailable, keep the current language. |
| Window resize | Continue playback when the app remains active. Do not recreate the audio player for a new layout. |
| Background, lost audio focus, or interruption | Pause and save. On return show Resume; do not start unexpected audio. |
| Bedtime reminder | Off by default; options 5, 10, or 15 minutes. Count active session time, freeze during pause/background, and present the reminder at the next safe boundary. |
| Goodnight | Save progress, cancel pending speech, fade sound, and leave a quiet resting screen. |

Display the nickname in story text. For the fully offline recorded MVP, use a recorded “little explorer” fallback wherever arbitrary names cannot be spoken. A caregiver pronunciation preview should preview the actual audio behavior. Optional on-device speech requires a separate quality check for supported voices; remote personalized narration is a later opt-in feature, not a hidden dependency.

Configure audio for playback only. Merge this plugin entry into the existing Expo configuration; do not replace other configuration entries. These options require a new native build. [Expo Audio][expo-audio]

```json
{
  "expo": {
    "plugins": [
      [
        "expo-audio",
        {
          "microphonePermission": false,
          "recordAudioAndroid": false,
          "enableBackgroundRecording": false,
          "enableBackgroundPlayback": false
        }
      ]
    ]
  }
}
```

Apply the matching runtime audio policy and lifecycle handlers as well; build-time flags alone do not implement pause/resume behavior. Keep vibration off initially. No microphone, account, advertising, chat, or child-facing external links are needed for the proposed first release.

## 11. Initial project setup in Claude Code

Install a supported Node.js LTS release, Git, and Claude Code on the development machine. Use the official installation guidance for the host operating system. These commands are a starting sequence for a **new project**, based on the documentation checked on the date above:

```sh
npx create-expo-app@latest moonlit-tales --template default@sdk-58
cd moonlit-tales
claude plugin install expo@claude-plugins-official
npx expo install react-native-reanimated react-native-worklets @shopify/react-native-skia
npx expo install expo-audio expo-sqlite expo-asset expo-dev-client react-native-safe-area-context
npx expo install jest-expo jest @types/jest --dev
npx expo install @testing-library/react-native --dev
npx expo install --check
npx expo-doctor
claude
```

Inside Claude Code, run `/mcp` to connect the Expo plugin to the development account when using its account-backed services. Retain the scaffolded Router dependencies and follow the installed SDK's Babel/worklets configuration. Configure `jest-expo` and the native-library mocks using the versions actually installed. [Expo Claude integration][claude-expo] · [Expo unit testing][expo-testing]

For the SDK 58 baseline, verify that Jest and its types resolve to major version 30 and that Router tests use React Native Testing Library 14 or later, as required by the current Expo testing guide.

Create a development build immediately and add the fold module during the first technical milestone. For local Android builds, configure Android Studio and the Android toolchain; local iOS builds need macOS and Xcode. EAS can build iOS binaries from a Windows development workflow, but signing and real iPhone/iPad testing remain necessary. [Development builds][expo-dev-builds]

For EAS, install or invoke EAS CLI, sign into the developer account, configure the project, and create a `development` build profile with `developmentClient: true`. Then build for each target platform and start Metro for the installed development client. Keep development and release profiles separate. Rebuild after native module or native configuration changes. [EAS build setup][eas-build]

Put this file and the UX proposal in the project context. Add concise project rules to `CLAUDE.md` or the project's existing agent instructions: offline first release, no layout-owned story state, no duplicate choice commits, native accessible controls, supplied art only, required reduced-motion behavior, and device verification before marking a native feature complete.

## 12. Implementation milestones

Complete one milestone and review its working behavior before expanding it. Start with the technically demanding scene and recovery behavior rather than producing all screens as disconnected mockups.

| Milestone | Deliverable | Acceptance condition |
| --- | --- | --- |
| 1. Native foundation and visual proof | Development builds; root state provider; a pond scene with water, glow, breathing, blinking, narration, and one choice; initial fold adapter. | Works on Android and iOS. Resize does not restart narration or lose the choice. Reduced motion gives a fully playable static version. |
| 2. Complete Moon Forest | Four scenes, both clearing branches, checkpoints, Replay, Pause, ending, and recovery. | Both branches reach the den. Double taps commit once. Relaunch restores the last valid state. Completion is independent of replay progress. |
| 3. Full app flow | Name entry, Home, map previews, settings, caregiver actions, and Goodnight. | First launch and returning-user flows match the proposal; Settings returns correctly; no unexpected audio starts. |
| 4. Remaining content | Cloud Garden and Sleepy Sea; all English assets and the two selected narrator voices. | Twelve core scenes are reachable, playable offline, and independently saved. Every scene tap has a control alternative. |
| 5. Adaptive and accessible polish | Tablet, landscape, split-window, fold posture, large text, focus, and motion refinements. | Device matrix passes, hinges obscure no essential content, and touch bounds track visual placement. |
| 6. Release candidate | Optimized asset bundle, migration checks, release-like builds, and caregiver/child usability review. | Measured performance is acceptable on baseline devices; recovery and offline tests pass; unresolved limitations are recorded. |

Suggested first prompt for Claude Code:

```text
Read techstack.md and the updated Moonlit Tales UX proposal.
Implement milestone 1 only in this Expo project.

Inspect package.json and use SDK-compatible versions of Reanimated,
Worklets, Skia v2, expo-audio, expo-sqlite, and expo-dev-client.
Keep a pure TypeScript story reducer and an app-level session provider
separate from the scene renderer and responsive layout.

Build the pond scene using supplied art layers: slow water movement,
a four-second glow, gentle breathing, and aligned blink frames.
List any missing asset files; use clearly identified placeholders only
where needed. Keep captions and controls as native accessible components.

Add one guarded choice, an atomic save, pause/resume, reduced motion,
compact and wide layouts, and the Android fold-feature adapter with a
fallback for unsupported platforms. Preserve state during reflow.

Run type checking and meaningful reducer/component tests. Explain the
exact development-build steps and which device checks remain unverified.
Do not mark visual fidelity or device performance as tested without evidence.
```

## 13. Verification and completion criteria

Write tests for behavior that could lose progress or make the game unusable. Test the pure engine without loading Skia or audio. Mock native boundaries for component tests; use physical devices to judge animation, sound, and fold behavior. A passing JavaScript test suite does not prove native rendering quality.

| Area | Required checks |
| --- | --- |
| Content | Unique IDs; every asset and locale key resolves; all branches terminate; each story has four core scenes. |
| State and saves | Repeated choice events, replay, restart confirmation, independent bookmarks, completion during replay, save failure, and checkpoint migration. |
| Interruption | Background, lost audio focus, process recreation, Settings return, and a stale narration callback arriving after navigation. |
| Reflow | Resize during narration, a pressed choice, reaction, pause, and story preview. Preserve state and logical focus; no duplicate commit. |
| Phones | Small and large Android/iPhone windows, both orientations, cutouts, keyboard, and long nicknames. |
| Larger screens | Android tablets and iPads, portrait/landscape, narrow split windows, and widths around each breakpoint. |
| Foldables | Outer/inner displays, open flat, book, tabletop, separating hinges, missing fold data, and the compact-region fallback. |
| Accessibility | Large text, longer translated labels, TalkBack/VoiceOver, keyboard/pointer, high-contrast text, spoken choice help, and reduced motion. |
| Offline and audio | Fresh installed release-like build in airplane mode; all three stories and required voices available; music ducking and mute; no automatic resume after interruption. |
| Performance | Frame pacing, texture memory, transition loading, and audio continuity on selected baseline Android and Apple devices. |

Run TypeScript, linting, content validation, and the meaningful automated tests on each milestone. Reserve broader device regression for changes that affect layouts, native code, audio, or persistence. If Maestro is added later, use it for repeatable navigation and recovery flows; it does not replace visual review.

Release acceptance includes a child being able to reach a story, complete it without a precision gesture, stop at Goodnight, and return to the correct bookmark. Validate the proposed 5–8-minute pacing and calmness with families rather than assuming animation timings alone achieve them.

## 14. Decisions that may change the stack

- **Real-time 3D:** If freely moving 3D characters, camera control, or physical simulation becomes essential, reassess the rendering approach before expanding the content library.
- **Sophisticated character rigs:** Consider a dedicated rigged-animation tool only if authored sprite sequences become impractical. Rive or similar tooling would add an asset-authoring dependency beyond the current Claude-centered workflow.
- **Cloud content or accounts:** Add a backend only when synchronization, remote story packs, or account recovery is explicitly in scope.
- **Generated narration or stories:** Treat these as a separate product change with network behavior, content controls, and caregiver choices; they are unnecessary for the current proposal.

## 15. Official references

These references support framework capabilities and setup. Animation timings, story behavior, and adaptive acceptance criteria come from the UX proposal; architectural boundaries and build phases are recommendations in this guide. Recheck version-specific instructions when initializing or upgrading the project.

- [Claude Code and Expo][claude-expo]
- [Create an Expo project][expo-project]
- [Expo Router introduction][expo-router]
- [Reanimated installation for Expo][expo-reanimated]
- [Reanimated timing animations][reanimated-timing]
- [Skia installation for Expo][expo-skia]
- [React Native Skia v2 installation and compatibility][skia-v2]
- [Expo Audio][expo-audio]
- [Expo SQLite][expo-sqlite]
- [Expo asset handling][expo-assets]
- [React Native window dimensions][rn-window]
- [Safe-area context][safe-area]
- [Expo orientation and tablet configuration][expo-config]
- [Android fold-aware layouts and folding features][android-folds]
- [Adding custom native code to Expo][expo-native]
- [Expo development builds][expo-dev-builds]
- [EAS build setup][eas-build]
- [Expo unit testing][expo-testing]

[claude-expo]: https://docs.expo.dev/agents/claude/
[expo-project]: https://docs.expo.dev/get-started/create-a-project/
[expo-router]: https://docs.expo.dev/router/introduction/
[expo-reanimated]: https://docs.expo.dev/versions/latest/sdk/reanimated/
[reanimated-timing]: https://docs.swmansion.com/react-native-reanimated/docs/animations/withTiming/
[expo-skia]: https://docs.expo.dev/versions/latest/sdk/skia/
[skia-v2]: https://wcandillon.github.io/react-native-skia/v2/docs/getting-started/installation/
[expo-audio]: https://docs.expo.dev/versions/latest/sdk/audio/
[expo-sqlite]: https://docs.expo.dev/versions/latest/sdk/sqlite/
[expo-assets]: https://docs.expo.dev/develop/user-interface/assets/
[rn-window]: https://reactnative.dev/docs/usewindowdimensions
[safe-area]: https://docs.expo.dev/versions/latest/sdk/safe-area-context/
[expo-config]: https://docs.expo.dev/versions/latest/config/app/
[android-folds]: https://developer.android.com/develop/adaptive-apps/guides/foldables/make-your-app-fold-aware
[expo-native]: https://docs.expo.dev/workflow/customizing/
[expo-dev-builds]: https://docs.expo.dev/develop/development-builds/introduction/
[eas-build]: https://docs.expo.dev/build/setup/
[expo-testing]: https://docs.expo.dev/develop/unit-testing/
