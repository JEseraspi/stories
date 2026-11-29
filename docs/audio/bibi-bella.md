# Bibi and Bella story narration

Updated 7 November 2026. The first playable `bibi-bella` story uses one locally bundled English narrator: **Heart storyteller**, the stock Kokoro `af_heart` voice. This replaces all 21 Microsoft Zira Desktop recordings from 2 November following the request for a softer, more natural storytelling voice. The production direction is a warm adult female voice, unhurried phrasing, gentle questions, and space between actions. It is generated speech, not a human recording or a cloned personal voice. Audible naturalness and comfort still need human review.

The words, filenames, and story/scene/asset/narration/reaction identities stay stable. Text, choice labels, and responses come from `src/content/locales/en/bibiBella.ts`; no child's nickname is synthesized or uploaded. The ending records the fixed "little explorer" fallback. There is one complete recorded voice; the existing warm/gentle settings labels do not establish a second voice pack.

The pack contains 21 separate WAVs: four scene introductions with their exact question appended, eight spoken choice labels, eight committed-choice responses, and one ending. The script ledger and production settings are in `assets/audio/narration/bibi-bella/script.json`. The neighboring `production.json` records measured durations, sample formats, levels, encoded hashes, shared IDs, and readiness. `src/content/bibiBellaAudio.ts` resolves every clip through a literal bundled require. The files use **24,000 Hz, mono, PCM16**, total **98,285 ms** in summed rounded clip durations and **4,718,604 bytes**, with **zero clipped PCM samples**. Readiness is **integrated generated draft**.

| Scene | Intro narration ID | Choice label IDs | Response IDs |
| --- | --- | --- | --- |
| Daisy garden | `daisy-garden.intro` | `wave.label`, `buzz.label` | `wave.response`, `buzz.response` |
| Dewdrop | `dewdrop.intro` | `share-dewdrop.label`, `leaf-cup.label` | `share-dewdrop.response`, `leaf-cup.response` |
| Evening path | `evening-path.intro` | `walk.label`, `flutter.label` | `walk.response`, `flutter.response` |
| Goodnight promise | `goodnight-promise.intro` | `wave-goodnight.label`, `blow-kiss.label` | `wave-goodnight.response`, `blow-kiss.response` |
| Peaceful ending | `ending` | - | - |

## Production and provenance

Authoring uses `kokoro-js` **1.2.1**, the `onnx-community/Kokoro-82M-v1.0-ONNX` model in **q8** precision on the CPU, and stock voice `af_heart` with runtime identity `kokoro-heart-en-us`. Speech is generated at **0.9 speed**. PCM preparation applies a uniform gain of 0.8, reduced only if needed to respect the 0.794 peak ceiling, and adds 120 ms of leading and 240 ms of trailing silence. It does not trim source speech, resample, add effects, or mix music into narration. Unprocessed float32 mono masters and per-clip generation facts remain under `.artifacts/narration-authoring/output/`.

The [Kokoro library](https://github.com/hexgrad/kokoro/blob/main/kokoro.js/README.md) documents local generation and voice selection. The [ONNX model repository](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX) identifies its license as Apache-2.0; the library also carries Apache-2.0. These source licenses were checked on 7 November 2026, and their attribution is retained in `LICENSE-Kokoro.txt` beside the narration files. This records the stated model/tool licenses without claiming a separate legal review of generated output.

The authoring dependencies and downloaded model live under `.artifacts/narration-authoring/`. They are not app dependencies, are never imported by the runtime, and do not change the root package or lockfile. Public model files are downloaded for local production; the story text and child data are not sent to a speech service. Installed playback uses only the bundled WAVs and existing audio adapters. The previous Zira WAVs and ledgers are retained locally under `.artifacts/narration-authoring/previous-zira/`.

## Reproducing the recordings

From the project root, install the isolated authoring tool and generate staging files:

~~~powershell
npm install --prefix .artifacts/narration-authoring --no-audit --no-fund --save-exact kokoro-js@1.2.1
node assets/audio/narration/bibi-bella/author-narration.cjs
~~~

The PowerShell wrapper `author-narration.ps1` invokes the same Node authorer. Its optional first argument is a script ledger. The Node tool also accepts an output directory and an authoring-tool directory as its second and third arguments. Default output is `.artifacts/narration-authoring/output/`; generation never replaces the bundled recordings directly.

Review all staged WAVs and `generation.json` against the exact script before promoting them. Keep unprocessed masters and existing bundled files until that review is complete. Copy only the 21 ledger-named WAVs into the bundle, then regenerate the measured production record and static registry:

~~~powershell
$storyNarrationLedger = Get-Content -LiteralPath 'assets/audio/narration/bibi-bella/script.json' -Raw | ConvertFrom-Json
foreach ($storyNarrationCue in $storyNarrationLedger.cues) {
  Copy-Item -LiteralPath (Join-Path '.artifacts/narration-authoring/output' $storyNarrationCue.filename) -Destination (Join-Path 'assets/audio/narration/bibi-bella' $storyNarrationCue.filename)
}
node assets/audio/narration/bibi-bella/inspect-narration.cjs
npm run check
~~~

The inspector decodes real RIFF chunks, validates PCM format and complete sample frames, rejects silent/clipped files, measures duration/peak/RMS, hashes each file, and updates the runtime registry only after every clip passes. It does not transcribe or listen to speech. Local Whisper tiny.en processed all 21 clips for a separate script-coverage check, recorded in `.artifacts/narration-authoring/transcript-check.json`. Names, spelling, and short-label differences remain automatic transcription uncertainty, rather than proof of the exact audible words. Explicit phoneme hints address "Bibi" as "BEE-bee" and "Bzz" as a voiced buzz through the public tokenizer and `generate_from_ids` API, without changing the script ledger. A transcript or passing file checks do not establish naturalness or listening comfort.

## Playback and verification

All speech is one-shot. The existing session coordinator owns startup, replay, spoken-choice previews, stopping on choice/menu/navigation, explicit resume, mute/volume, and playback tokens. Introductions include their displayed questions. Replay does not rerun a choice or advance progress; responses start after the choice is durably saved. The ending is separate from the historical completion badge. Utterance-level files can resume at a saved millisecond position; there is no sentence-boundary index in this pack.

The replacement is story content version 2 with an explicit narration-only upgrade from version 1. Restore first validates the complete old bookmark, then resets an unfinished narration position to the start of its replacement recording. Branches, progress, and finished-clip status are preserved; the next save persists version 2. This avoids carrying an old voice's millisecond offset into a differently timed recording.

Read to me deliberately enables sound and automatic narration, restoring normal narration volume when the saved level is zero. The root session applies audible gain and requests playback within the tap before persisting settings, preserving the browser's user-gesture opportunity. Muted/zero-volume sessions do not run inaudible clips or mark those lines delivered. Muting stops current speech, retains its unheard position, and rejects late completion callbacks. Matching settings updates do not create a second voice. Returning from interruptions still requires explicit resume.

Native playback uses the existing `expo-audio` adapter; web preview observes `HTMLAudioElement.play()` promises. Stops silence and release each media instance. The replacement adds no microphone permission, runtime model, remote request, provider SDK, or new playback owner. Welcome music is suspended in the player; speech has intentional quiet underneath. No bee effect or new ambience/music is produced by this voice change.

The [short storyteller preview](../../.artifacts/narration-review/soft-storyteller-preview.wav) lasts **22.230 seconds** and contains **1,067,084 bytes**. The separate [full-story preview](../../.artifacts/narration-review/bibi-bella-full-story-preview.wav) follows wave -> shared dewdrop -> Bibi -> goodnight wave, with eight 0.5-second gaps between the nine complete recordings. It lasts **63.490 seconds** and contains **3,047,564 bytes**. The neighboring JSON records actual clip boundaries and provenance. These audition artifacts are separate from runtime clips and do not establish listening acceptance.

The complete Jest suite passes **752 tests across 93 suites**, including recording-upgrade restoration, saved branch preservation, and measured audio-pack coverage. TypeScript, ESLint, and the production web export pass. All 21 exported narration files match the bundled files' SHA-256 hashes. The export is under `.artifacts/narration-review/heart-web/`. The online `npm run check` stops at Expo dependency compatibility because 17 existing package pins lag its expected versions. Full test and check results are recorded in `.artifacts/narration-review/test-heart.log` and `check-heart.log`.

Human verification of the exact audible transcript, character-name pronunciation, natural phrasing and joins, listening comfort, family comprehension, physical-device decoding/volume, iOS hardware silent mode, OS interruptions, native pause/replay, and installed offline playback remains outstanding. Local transcription is an automated check with limits on names and short utterances; it does not replace listening. Human audition and an installed release-like build in airplane mode remain acceptance work.
