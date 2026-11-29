# Name and Home music

## Music control placement — 23 October 2026

Name and Home place the shared icon-only music control inside their illustrated page composition, at the lower-right corner with safe-area spacing. They no longer reserve a separate footer below the artwork. The control scrolls with the page; foreground padding keeps it separate from form and menu actions. As of 31 October, Settings places its control at the right of the existing Back row with safe-area spacing. Settings now fixes its page and scenery to the viewport and removes page scrolling and footer reserves; see [Settings viewport layout](../settings-viewport-layout.md). Settings uses the existing root music owner and saved mute preference. Dialogs hide the underlying control, and Home's Goodnight presentation keeps it absent.

For the initial 31 October mute-placement adjustment, `npm run check` passed TypeScript, lint, cached/offline Expo dependency validation, and all 549 tests across 70 suites. Expo warns that offline dependency validation is less reliable. An additional concurrent focused run hit one room-motion test timeout; the music placement test passed in both runs. That initial browser review could not proceed because Computer Use could not verify the current browser URL. The subsequent [Settings viewport correction and browser review](../settings-viewport-layout.md) supersede the initial placement verification; native-device behavior remains unverified.

The 38-unit visible disc, 48-unit native touch target, accessible labels, and playback coordinator are reused. Component coverage checks placement, presses, resizing, Name draft retention, inactive pages, and dialog visibility. Physical-device safe areas, keyboard behavior, screen readers, native rendering, and audible playback remain unverified for this placement change.

Validation: `EXPO_OFFLINE=1 npm run check` passes TypeScript, lint, cached Expo compatibility validation, and all 324 tests across 39 suites. Expo warns that offline dependency validation is less reliable; the online check was blocked by restricted network access. `npm run bundle:web` also passes.

An isolated Chrome review of the exported build verified Name at 390×844, 320×568, 1280×900, and 844×390: the control stays inside the background, remains a 48×48 hit target, avoids other controls, and preserves the draft through resize. Home's compact capture also shows the control inside the background with a valid hit target and no control overlap. The review stopped on a strict viewport assertion at Home's fractional bottom coordinate (844.03125 versus 844); this is not recorded as a full browser pass. Settings, mute actions, dialogs, and Goodnight remain unverified in-browser, with component coverage above. No runtime or console errors were observed. Evidence is under `.artifacts/mute-background-review/`; temporary browser contexts, processes, and servers were cleaned up.

## Current instrumental revision — 22 October 2026

The user replaced the music-box direction with an instrumental soundtrack and requested a small icon-only toggle. The active cue is **A Little Light at Home — Instrumental**: sampled acoustic grand piano, sparse broken chords, a lower-register melody, restrained sustained strings, and gentle room reverb. It is an original composition, not a transcription or sample of the linked recording. The YouTube page title was checked, but the reference recording could not be auditioned here; exact musical similarity remains unverified.

| Field | Current cue |
| --- | --- |
| `assetId` | `shared.name-home.instrumental` |
| Category / binding | Background music shared by Name and Home; no story, scene, reaction, or narration binding |
| File | `assets/audio/music/a-little-light-at-home-instrumental-loop.wav` |
| Intended use | One continuous root-owned player across Name → Home and responsive layout changes |
| Score | 24 bars of 4/4 at 64 BPM, D major / relative-minor shading; no singing, percussion, or effects |
| Loop | 90 seconds; `[0, 3969000)` sample frames at 44,100 Hz, end exclusive |
| Start / stop | Existing quiet fade-in; mute or cancel preparation immediately; Goodnight fades out; interruption/foreground return requires explicit resume |
| Controls | Icon-only speaker in a dedicated bottom-right safe-area dock, 38-unit visible disc and 48-unit native touch target; accessible action labels retained |
| Readiness | Integrated instrumental draft; technical inspection passed; audible/native-device review unverified |

The root provider/coordinator and installed playback adapters are reused. The literal import in `src/content/welcomeMusic.ts` now resolves only the instrumental export. The former music-box file and source are preserved as superseded authoring references and are not imported by the runtime. Existing Settings mute and volume preferences remain authoritative.

The authoring source is `tools/audio/compose-instrumental.cjs`. It creates editable MIDI, renders separate piano and string masters with **FluidSynth 2.6.1** and **GeneralUser GS 2.0.3**, folds actual note/reverb release tails onto the cyclic timeline, and exports stereo PCM16 WAV. The authoring tools, sound bank, MIDI/float masters, stems, and standalone faded listening copy are under ignored `.artifacts/instrumental/`; the app bundles only the final WAV. No package, native configuration, account, or runtime network capability was added.

The official renderer archive SHA-256 was verified as `fab7a2e4b85675b66970f97a39bbc239729c5e0f237198b5922a6a73cbc8677c`; the instrument-bank hash is `9575028c7a1f589f5770fccc8cff2734566af40cd26ed836944e9a5152688cfe`. GeneralUser's [license](https://github.com/mrbumpy409/GeneralUser-GS/blob/main/documentation/LICENSE.txt) permits private/commercial music creation and recordings while disclosing incomplete historical sample provenance. Its complete license is retained at `assets/audio/music/licenses/GeneralUser-GS-LICENSE.txt`; the source bank is not distributed in the game. FluidSynth is an LGPL authoring tool; [its licensing FAQ](https://www.fluidsynth.org/wiki/LicensingFAQ/) distinguishes generated music from the software license. The [official CLI manual](https://www.fluidsynth.org/wiki/UserManual/) and downloaded renderer's version/output-format help were checked before rendering.

Reproduction requires the authoring renderer and bank at the source script's documented paths, or `MOONLIT_FLUIDSYNTH` / `MOONLIT_SOUNDFONT` overrides. Then run:

```powershell
node tools/audio/compose-instrumental.cjs
node tools/audio/review-music-box.cjs --instrumental
```

The shared independent verifier supports both revisions. The current recording passed 25 checks: all four exports plus the three-seam review decode through Chrome's `OfflineAudioContext`; actual WAV metadata is 90 seconds, 44,100 Hz, stereo PCM16, 15,876,044 bytes. Measured peak is −8.000117 dBFS, per-channel RMS −23.14235/−23.68954 dBFS, zero clipped samples, and last-to-first steps of 5/51 PCM16 integer units within local waveform variation. The two decoded stems reconstruct the mix within one PCM16 unit over 7,938,000 interleaved samples. True peak/LUFS were not measured. These results do not establish an inaudible seam or listening comfort.

Current listening page: `.artifacts/instrumental/review.html`; faded copy: `.artifacts/instrumental/a-little-light-at-home-instrumental-preview.wav`; independent measurements: `.artifacts/instrumental/verification.json`; retained provenance: `assets/audio/music/instrumental-production.json`. The listening page has no autoplay and includes repeated seam examples. Human listening, physical-device playback, actual OS interruptions/headphone unplug, and family acceptance remain unverified.

Final validation on 22 October: `EXPO_OFFLINE=1 npm run check` passes 323 tests across 38 suites, TypeScript, lint, and the offline compatibility check (Expo warns that offline validation is less reliable). Android/iOS Hermes and web exports pass with the new instrumental bundled. Seventeen production-browser checks pass with zero runtime/audio errors: icon-only 48-unit controls, actual 90-second media decoding/playback, Name → Home continuity, reflow, mute/resume position, Goodnight fade, explicit return resume, synthetic focus/visibility interruptions, and a seek across the actual loop boundary. OS audio output was muted during browser verification; this is technical playback evidence, not a listening assessment. Evidence and compact/wide captures are in `.artifacts/instrumental/runtime-verification.json` and the adjacent `runtime-*.png` files.

## Superseded music-box revision — 21 October 2026

The following is the earlier production record. Its timbre, runtime registration, and control placement are superseded by the current revision above.

Production date: 21 October 2026. Scope: one original instrumental music-box cue for both existing welcome pages. The user explicitly requested creation and connection to Name and Home.

## Production brief and cue sheet

Working title: **A Little Light at Home**. Welcoming, tender, slightly wistful bedtime music; gentle music-box tines, a sparse upper-register melody, broken extended chords, and a small stereo room. No vocals, percussion, environmental effects, or dramatic build. Original composition; the YouTube reference is creative context rather than an audio sample or transcribed score.

Reference: [Chugakusei Nikki — Futari, Yurusarenu Omoi / Hijiri no Theme](https://www.youtube.com/watch?v=9mJImkJh7m0). The page title was retrieved; the recording could not be auditioned in this environment. Similarity to its actual melody, arrangement, and timing is unverified.

| Field | Cue |
| --- | --- |
| `assetId` | `shared.name-home.music-box` |
| Category | Background music |
| `storyId` / `sceneId` | Not applicable: shared Name and Home interface, outside a story |
| `reactionId` / `narrationId` | Not applicable: instrumental |
| Intended use | One continuous player across Name → Home, without restarting on layout changes |
| Trigger / stop intent | Begin after audio is enabled; stop on leaving the welcome flow; fade to silence on Goodnight |
| Loop intent | Whole-file repeating 90-second region, quarter note = 64 BPM, 3/4, 32 bars |
| Mixing handoff | Quiet bed; begin around 0.3 player gain and tune by listening; fade in over 1.2 seconds and out over 1.5 seconds; lower under future speech |
| Lifecycle handoff | Respect mute; pause on background/interruption; require explicit resume after interruption |
| Readiness | Integrated local draft; technical inspection passed; audible review and native-device acceptance remain unverified |

This cue sheet is an authoring handoff, not a new runtime schema. Narration, animal effects, ambience, and story gameplay remain outside this request. A narrow welcome-music coordinator connects the shared cue to Name and Home.

## Authoring capability and provenance

Local original composition and instrumental synthesis using Node.js standard-library typed arrays, math, and PCM WAV export. The editable score and synthesizer are retained in `tools/audio/compose-music-box.cjs`. There are no downloaded samples, external soundfonts, reference-audio extracts, paid services, new package dependencies, or runtime network calls. A plugin capability search found optional external generation services, but this local instrumental synthesis can produce the requested files directly.

The chosen tool's [Buffer documentation](https://nodejs.org/api/buffer.html) was checked for binary export. Authored composition and synthesis source are supplied with the project; Node.js's [license](https://github.com/nodejs/node/blob/main/LICENSE) was checked. No third-party composition or sample rights are asserted or transferred for the linked soundtrack.

## Verification and delivery

The rendered draft is `assets/audio/music/a-little-light-at-home-loop.wav`. It is a 90-second stereo PCM16 WAV at 44,100 Hz, 15,876,044 bytes, with loop bounds `[0, 3969000)` sample frames (end exclusive). Notes and room tails are rendered on a circular timeline; the looping export has no entrance/exit fade or lossy-codec padding. This construction still requires audible seam review and target-player validation.

The standalone listening copy has a 1.2-second entrance fade and a four-second exit fade: `.artifacts/music-box/a-little-light-at-home-preview.wav`. It is not the looping runtime candidate. Melody and accompaniment WAV stems, the editable score event ledger, and local review evidence are retained under `.artifacts/music-box/`, which is ignored by Git; regenerate them from the retained source when needed. All four exports use the same timeline and mix gain.

To regenerate the cue and authoring files:

```powershell
node tools/audio/compose-music-box.cjs
```

Independent inspection passed 25 checks. All four exports and a 25-second seam-review file decoded in Headless Chrome 155 through `OfflineAudioContext`. The loop's measured maximum sample peak is −8.000117 dBFS; channel RMS levels are −21.5051/−21.0538 dBFS, with zero clipped samples. RMS is not perceptual loudness; true peak and LUFS were not measured. The last-to-first sample jumps are 4/20 PCM16 integer units, within the local waveform's normal variation. The two decoded stems reconstruct the loop within one PCM16 integer value across all 7,938,000 interleaved samples.

To regenerate independent measurements and the local listening page:

```powershell
node tools/audio/review-music-box.cjs
```

Browser decoding requires a local Chrome DevTools endpoint (defaults to port 9333). The review page is `.artifacts/music-box/review.html`; measurements are `.artifacts/music-box/verification.json`. Nothing plays automatically on this review page. It provides the listening preview, repeating complete loop, and three unchanged seam examples, with boundaries at 4, 12.5, and 21 seconds.

Runtime integration uses a literal local asset import and one root-owned welcome-music owner above Router. Native live controls on both pages dispatch playback intent; Name → Home and window reflow retain the same owner. Goodnight and foreground/interruption behavior are part of that narrow integration, not a full narration or story audio system.

`src/content/welcomeMusic.ts` registers the file with `require`. `WelcomeMusicProvider` owns `welcomeMusicCoordinator` and its native/browser adapters above the navigator. It starts at 0.3 gain with a 1.2-second fade-in; Name/Home offer live native Play/Mute/Resume/Retry controls. Browser autoplay refusal leaves a Resume control. Goodnight fades out over 1.5 seconds; caregiver return remains quiet until Resume. Route inactivity, background, focus loss, and unexpected playback interruption suspend music. Reflow and the Name → Home crossfade do not recreate the player. Native suspension captures position, silences/releases the native instance, and recreates/seeks only on explicit play to avoid Expo's native automatic-resume behavior. Mute is session-only and separate from the saved profile and reduced-motion preference.

Validation: `npm run check` passes with `EXPO_OFFLINE=1` (32 suites, 274 tests), including coordinator cancellation, stale native callbacks, web autoplay rejection, position restoration, provider lifecycle/StrictMode, accessible controls, and the Name → Home music intent. Online Expo compatibility lookup was blocked by network permissions; offline metadata reported installed dependencies compatible and warned that offline validation is less reliable. No dependencies or native configuration were changed.

The production web export and Android/iOS Hermes exports include the actual bundled WAV. Exports are not compiled native binaries or installed-device playback evidence. The sandbox initially prevented the Hermes executable from running; the authorized retry outside the sandbox completed.

A file-level check does not establish audible quality, musical similarity, native gapless looping, real-device loudness, comfort under narration, or family acceptance. Human listening and device checks remain unverified.
