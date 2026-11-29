# Gameplay, narration, and recovery

Use these behaviors when designing or implementing transitions, selection guards, service coordination, native input, or lifecycle recovery. Adapt phase/field names to existing contracts rather than adding a parallel engine.

## Player phases

| Phase | Behavior |
| --- | --- |
| Loading | Resolve the scene, compatible checkpoint, and required media while keeping controls stable. Restore valid state or offer recoverable Retry and Story map actions. |
| Narrating | Present introductory text/audio, then await input. Show choices early stops introductory playback and reveals controls; it does not select a branch. |
| Awaiting input | Accept one semantic action for an available interaction slot. Scenic taps and native controls dispatch the same guarded action. |
| Committing | Persist the accepted choice, effects, and checkpoint atomically. Reject further selection until success or recovery. |
| Feedback | After commit, request the short character reaction, then play response narration. Track delivery to recover without reapplying branch effects or skipping unheard speech. |
| Ready for Next | Wait for deliberate input. Persist the destination and the prior core scene's completion before a visual transition. |
| Paused | Retain the underlying phase, playback identity/position, choice preview, and active-time bookkeeping. Resume explicitly. |
| Ending presentation | Record historical completion once on final-scene entry while still allowing final narration, interaction, and peaceful ending controls. |
| Error | Keep the last valid checkpoint and present clear recovery choices. Do not reset progress or pretend a failed service operation succeeded. |

These are observable responsibilities, not a required enum. A completion badge is historical progress; it must not replace the live presentation phase and skip playable final content. A completed story can have an active replay run and a separate bookmark. Core-scene beads count core scenes, not branch variants or replayed audio.

## Semantic selection and serialized commands

Use the existing persisted `(runId, sceneId, choiceSlotId)` identity plus an expected checkpoint revision. `interactionSlotId` in a production handoff denotes the same slot; do not require a rename or data migration just to match documentation. A new UI event ID cannot make a second selection valid. The reducer checks phase, slot availability, and revision; the repository enforces uniqueness and the transaction. Immediately disable or reject additional selection during commit.

Persist choice identity, effects, branch, and checkpoint in one transaction before feedback or navigation. Serialize checkpoint writes so an older narration-position save cannot overwrite a committed branch. Distinguish a retry from a fresh decision. After a timeout or ambiguous save outcome, query the stored interaction identity/revision to reconcile whether the transaction committed before retrying; do not insert a second choice or replay its semantic effects. Retain retryable intent and the last valid checkpoint on failure.

Associate asynchronous commands with run, scene, checkpoint revision where relevant, and current command/playback/reaction tokens. Cancel or invalidate work on navigation, restart, voice switch, interruption, or session replacement. Reject late loads and playback/reaction callbacks after their token becomes stale. A canceled animation must not start response audio or unlock a replaced scene.

The coordinator, rather than an animation callback alone, determines how a reaction request finishes. Reduced motion and an intentionally static reaction need a defined completion path. Persist the delivery status needed to recover a completed versus interrupted reaction; reconcile interrupted delivery without applying branch effects twice. Do not promise exactly-once visual playback across process death merely because choice persistence is atomic.

Replay narration repeats speech only. It must not reselect, advance progress, navigate, repeat a character action, or replay the first-completion flourish. Read again may start a fresh run while retaining historical completion; keep that operation distinct from replaying the current line. Replacing an unfinished bookmark follows the proposal's Start again confirmation, without adding extra approvals to routine implementation work.

## Checkpoints and compatibility

Use the current versioned schema and store the data required to reconstruct the stable semantic state: content/schema versions, story/run/scene IDs, revision, selections and flags, completed core scenes, pending destination, current/underlying phase, reaction delivery, narration clip/sentence/position, reading mode, voice/locale, pause state, and reminder time as applicable. Keep transient animation frames and clocks out of progress storage.

Save after choices, at scene boundaries, before leaving or pausing, and periodically during narration. The proposal's roughly two-second narration interval is a tuning starting point, not a new fixed schema rule. Background callbacks alone are insufficient. Keep media outside SQLite and retain a previous valid checkpoint during migration or incompatible-content recovery.

Validate stable IDs and compatibility when content changes. Migrate through the existing repository or return to a documented compatible boundary while preserving the prior valid checkpoint; do not discard a chosen branch silently. Save stories independently. Editing profile/settings must not erase story progress.

After process recreation, offer explicit Resume at the stored position or current sentence boundary. Restore the chosen branch, pending response, and underlying phase without requiring the choice again, skipping unheard response narration, or repeating a completed character action. Surface a failed pre-navigation save rather than reporting successful persistence.

## Narration and reading support

One app-level coordinator owns narration, music, effects, and voice previews. It survives responsive presentation changes, prevents overlapping speech, ducks music under narration, and honors mute immediately. Build-time playback configuration alone does not implement these runtime policies.

| Interaction | Behavior |
| --- | --- |
| Read to me | Narrate and then wait for input or Next. No timer advances a scene. |
| Read together | Make reading/input available with automatic narration paused. Play speech only when requested. |
| Spoken choice help | First tap previews the label; the second confirms that same choice. Previewing is not a branch commit; choosing a different label changes the preview. Apply this consistently across choices. |
| Screen reader | Use native labels, focus order, and standard accessible activation. Do not require a second custom double-tap sequence on top of VoiceOver/TalkBack activation. |
| Voice preview/change | Stop an existing preview before starting another. Switch active story voice at the next sentence and reject stale playback callbacks. |
| Language change | Change live text and available narration together at a scene boundary. Retain the current working locale if the required pack is missing. |
| Background/audio focus loss/interruption | Pause and save. Show Resume on return; do not restart audio automatically. |
| Settings return | Return to the originating story and paused scene, retaining the underlying phase and branch. |
| Bedtime reminder | Count active session time only, freeze while paused/backgrounded, and present at a safe boundary. The original options are Off, 5, 10, and 15 minutes. |
| Goodnight | Save, cancel pending speech/reactions, fade audio, and present the quiet ending. Do not close the operating-system app or automatically launch another story. |

Nickname text stays live and wraps. The original offline recorded release uses the recorded "little explorer" fallback where arbitrary names cannot be spoken; a pronunciation preview must demonstrate actual playback behavior. Missing narration is an explicit gap or recoverable media error, not successful playback. Do not introduce recording or remote personalized narration as hidden dependencies.

## Accessible interaction and reflow

Provide native live text and controls for every required scenic tap, sequence, or item placement. A large Continue alternative must allow completion without precision dragging, shaking, microphone input, speed, or timing. Use the proposal's starting targets of at least 56 by 56 logical units and about 12 units between targets, stable touch bounds, solid readable text panels, and noncolor progress indicators. Decorative rendering cannot replace accessible semantics.

Retain the session above Router and compact/wide renderers. Rotation, folding, resizing, and font-scale changes preserve story/scene identity, selected branch, completed interaction, playback identity/position, reading mode, pause, reminder time, choice preview, and logical focus. Active-window resizing continues existing audio; do not recreate players or use layout keys/component mounts to reset the reducer.

Cancel a press if reflow moves its target, require a fresh tap, and restore logical focus to the corresponding native control after layout settles. Keep text wrapping and control reachability at large text sizes. Reduced motion must remain fully playable: static scenery and reactions cannot deadlock input, response narration, or Next. Use the actual layout/fold integration status; a fold type contract does not establish native fold detection.
