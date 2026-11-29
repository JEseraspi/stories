# Shared story production contract

Current product orientation is landscape only, by the explicit 30 October 2026 request. New scenes, assets, and visual handoffs must target landscape phone/tablet windows with safe-area, keyboard, short-height, and large-text adaptation. Do not create portrait variants. Keep orientation-independent character/prop layers and session ownership reusable. The original proposal and `techstack.md` remain unchanged as historical specifications.

This is the common handoff for the `story-creator` agent and the visual asset, audio, animation, and gameplay skills. It preserves the UX proposal and `docs/architecture.md` without creating runtime code or a second content schema. The current project remains a foundation until the user requests implementation.

## Authority and scope

Read the current request, `AGENTS.md`, `techstack.md`, `docs/architecture.md`, and the relevant proposal. The supplied proposal is `Bedtime_Story_UX_Proposal (1).docx`; discover real filenames when documents change. Inspect actual code and assets before treating a documented capability as implemented.

A request to create tooling or a plan does not authorize a game build or media generation. An explicit implementation or asset-creation request authorizes its scoped work and necessary shared support; do not insert new approval gates for routine steps already covered. Preserve the first release's offline runtime, bundled approved media, native accessible controls, and local progress. Do not silently introduce remote narration, accounts, analytics, recording, or a backend.

For story/asset creation, the user's story or idea is sufficient creative input. The AI derives the cast, character designs, settings, scenes, props, and reaction poses through the Assets skill. Finished artwork and character sheets are optional; missing artwork is work to produce within the requested scope. The actual design samples embedded in `Bedtime_Story_UX_Proposal (1).docx` define the required visual styling. Extract and visually inspect them and preserve that styling while adapting the depicted content to the user's story. External design services/accounts are not prerequisites. A tooling or planning request still produces no assets.

For requested audio creation, derive background music, animal sounds, background ambience, and narration cues from the story through `create-story-audio`. The proposal's calmness and reading behavior guide the sound direction; still illustrations are not recordings or an acoustic reference. Use actual tools that support each audio category. A speech generator is not automatically a music or animal-sound generator, and a skill does not install those capabilities. If production is unsupported, complete the cue/script/prompt handoff and identify the unproduced clips without pretending they are ready. Authoring services must not become runtime network dependencies.

## Story and scene brief

Use the existing project design format or a short task plan. Capture the following information only as needed by the request; do not generate empty files just to fill a template.

| Handoff item | Information to carry |
| --- | --- |
| Story | Stable identity, title/description keys, audience/mood, cast, intended duration, content/schema version |
| Scene | Stable identity, core-scene order, ordered narrative parts, setting, composition, narrative text/narration references, intended next boundary |
| Scene part | Existing scene/part reference, narrative beat, distinct background composition/layers, visible cast and character actions, triggers/end poses, transition, reduced-motion presentation |
| Interaction | Stable slot identity, available choices/actions, label keys/spoken labels, scene anchor, native control alternative |
| Outcome | Flags/effects, reaction identity, response narration, rejoin/destination, completion behavior |
| Presentation | Landscape design dimensions, layer order, character/prop anchors, protected bounds, phone/tablet and short-window placement |
| Media | Asset and clip identities, actual files, poses/states/voices, readiness and missing-media status |
| Recovery | Commit boundary, saved phase and revision, reaction/response delivery state, replay and migration semantics |

For each scene, identify what the child reads/hears, what input becomes available, what its outcome changes, how that outcome is saved, and which deliberate input advances the story.

### Backgrounds and character direction for every part

A scene part is an authored narrative beat that needs its own visual setting or action, including a branch-specific beat. Use existing scene, part, text, or reaction references to identify it; a sentence, animation frame, or window resize does not automatically create another part. This is an authoring breakdown, not a new runtime schema, route, choice slot, or checkpoint requirement.

Give every scene part a visibly distinct background composition that fits its story setting and events. For a return to the same location, preserve recognizable landmarks while authoring a different view, staging, or environmental state justified by the narrative. Reuse suitable approved layers, but do not count a renamed file, a token tint change, or one unchanged backdrop as different backgrounds.

Direct character movement from what happens in that part. Record the visible cast, placement, start pose, intended action/path or pose sequence, prop/contact anchors where relevant, trigger, end pose, and static reduced-motion equivalent. Walking, reaching, helping, carrying, or settling must have suitable artwork and choreography when the story calls for them; generic breathing/blinking alone does not portray those actions. Deliberate listening, sleeping, or resting poses are valid when the narrative calls for stillness. Do not make every character move merely to create variety or add actions that change the authored story.

Carry one ordered part-to-background-and-action mapping through assets, animation, gameplay, and applicable audio cues, including branch variations and transitions. Preserve the proposal's art style, cast identity, landscape framing, calm pacing, and coordinator ownership. Missing backgrounds or action poses remain explicit production gaps; they are not silently replaced with a single generic scene.

The original scope is children ages 4–7, three selectable stories, and four core scenes per story. Sessions target approximately 5–8 minutes with two to four meaningful choices. These are the initial release's defaults; a later explicit brief can change the scope. New stories need not use the original fox, owl, locations, or props. Preserve the established cast when extending existing content.

Branches rejoin a reassuring conclusion. No failure states, lives, rankings, urgency, frightening consequences, required precision/timing, or automatic next-story launch. The original reading panels use one or two short narrative sentences. Keep forgiving interactions and a large native alternative to required scenic taps. Original pacing and calmness need family validation.

## Identity and versioning

| Concept | Shared meaning |
| --- | --- |
| `storyId`, `sceneId` | Stable authored content identity, independent of routes and screen layout |
| Interaction slot | One semantic selection/action location inside a scene; the handoff may call it `interactionSlotId`, while the original content example and transaction use `choiceSlotId` |
| `choiceId` | The selected action within that slot; map to the existing content's `choices[].id` |
| `compositionId` | Scene drawing arrangement and design coordinate space |
| `characterId`, `assetId` | Character continuity and registered media identity |
| `reactionId` | Authored visual response referenced by both outcome and animation handoff |
| `narrationId`, `textKey` | Recorded/localized media and text references kept separate from branch logic |
| Run/revision/token | Runtime attempt, checkpoint revision, and active playback/presentation instance; not static media IDs |

These are semantic concepts, not a required new interface. Reuse actual field names and types. In particular, do not rename persisted `choiceSlotId` to `interactionSlotId` just to match documentation. Keep `(runId, sceneId, choiceSlotId)` uniqueness and expected-revision semantics, or their established equivalent, consistent through engine, coordinator, and repository.

Stable IDs survive layout changes and localization. Renaming or incompatible content changes require an explicit migration or compatible restore boundary that retains the previous valid checkpoint. Allowlist declarative conditions/effects; never evaluate executable expressions in story JSON. Validate unique IDs, supported actions, real references, valid links, and a route from every allowed branch to a peaceful ending. Intentional loops must be escapable.

## Asset handoff

For each media item, carry its stable ID, character/scene/reaction associations, actual source file or missing status, intended layer/state, format, and readiness/provenance. Distinguish supplied, generated, temporary, and missing media. Do not publish invented file paths as working resources or mark a temporary image/clip as final.

For visual media, record source pixel dimensions separately from intended scene size, transparency, frame order, canvas alignment, baseline, pivot, and any anchors/protected bounds. Declare units: scene positions/bounds use the composition's design coordinate system; normalized image pivots may use 0–1 coordinates; native window/fold bounds use React Native logical units. Use the same art-to-screen transform for visual anchors and hit areas.

For audio, carry the shared `assetId` and applicable `narrationId`, story/scene/reaction associations, category (music, animal/effect, ambience, or speech), locale/voice, and sentence/label/response identity. Include the actual delivered path, measured duration, encoding/sample rate/channels and PCM bit depth where relevant, plus one-shot/loop intent and measured loop bounds with declared units. Keep separate stems/clips so the coordinator can control narration, music, and effects independently. Record source/provider/prompt or recording provenance, usage terms when applicable, and readiness/listening status. Planned durations/paths are not measurements or working files. These are handoff concepts mapped to existing contracts, not a second runtime schema.

Text alone is not an audio asset. Keep the original offline recorded nickname fallback and do not pass a child's profile/name to an unrelated service by default. Generated media may use available creation tools within the requested scope; account connection, credentials, private-source uploads, and paid service operations retain their actual authorization requirements. Do not add microphone permissions, recording features, provider SDKs, or remote playback merely to author bundled files.

Runtime media IDs resolve through explicit imports or literal `require` calls in the shared asset registry. Authoring metadata may describe planned media, but runtime validation must reject unresolved required references. Bundle the requested initial story/voice resources and validate offline behavior in an installed release-like build.

## Animation and gameplay handoff

Gameplay describes a committed outcome with a `reactionId` and response narration identity. Animation consumes it using the registered character frames/parts/props and the shared composition. The session coordinator owns ordering, resource failures, cancellation, and scene/playback tokens; visual components do not independently save, navigate, or start narration.

Select each part's authored background and character direction from the current story state and accepted outcomes. Distinguish ambient loops, narrative presentation cues, and choice reactions so remounts, reflow, or narration replay do not repeat a completed action. Cancel the previous part's obsolete movement/cues on replacement; reduced motion presents the same narrative meaning with stable poses and no animation-dependent progress.

Keep a semantic reaction identity separate from an instance token so stale completion/cancellation callbacks cannot affect another run or scene. Distinguish reaction action delivery from response narration delivery when saving recovery state. Replay narration must not repeat the committed action, branch, progress bead, or flourish.

Presentation completion may report delivery to the coordinator, but an animation callback is never the only route to semantic progress. Static reduced motion, cancellation, or unavailable visual effects must have a defined nonblocking presentation path. Final completion history is also separate from the live phase: recording the badge on final-scene entry must not hide the final narration/interaction.

## Shared ownership

| Boundary | Owner |
| --- | --- |
| Story brief, contracts, work sequence, cross-skill integration | `story-creator` agent |
| Visual design/preparation/generation and asset handoff | `create-story-assets` skill |
| Music, animal sounds, ambience, narration authoring and clip handoff | `create-story-audio` skill |
| Skia/Reanimated compositions, reactions, comfort and visual lifetime | `animate-story-scene` skill |
| Pure engine, guards, session/service integration, accessible gameplay, recovery | `build-story-gameplay` skill |

Use the established source boundaries from `docs/architecture.md`. Mount session/services above routes and responsive landscape renderer replacements. Keep persistent progress, live session state, and frame-level visual state separate. A scene/branch is not a Router route. Do not create separate reducers, players, asset registries, or motion contracts for each story.

English and bundled recordings are the original starting scope, with stable IDs ready for Filipino. Use the nickname in live text and the actual recorded “little explorer” fallback when arbitrary names cannot be spoken. Do not show a usable language/voice option without its real local text/media.

When map/ending integration is requested, register the story once, save it independently, confirm replacement of unfinished progress, and retain the historical Finished badge on replay. All initial-release stories are playable from the start; do not add unlock conditions. Commit prior core-scene progress when leaving it and final completion once on final-scene entry. Present final content with map/Goodnight actions. Goodnight saves and stops/fades speech/sound without closing the OS app.

## Handoff result

Each specialist returns the same story/scene/interaction/reaction identities it received, files changed or produced, readiness/gaps, interface changes needed, and checks actually performed. Distinguish requested work completed, blocked work, temporary substitutes, and unverified device behavior. Use [story-verification.md](story-verification.md) for common acceptance evidence.
