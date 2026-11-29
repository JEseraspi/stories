# Motion and adaptive presentation

Read for motion design, character alignment, scene effects, or responsive placement. These defaults preserve the UX proposal's calm illustrated 2.5D direction; story themes may change its imagery. They do not require the original characters, branches, or scene count.

## Authored motion and alignment

Use layered painted scenery and softly rendered original characters, with warm action cues and solid readable panels where the brief follows the proposal. Real-time 3D and a free camera require a separate architectural decision.

Use the shared contract's ordered scene-part plan to direct each distinct background and the visible cast's placement and acting. For each relevant entry/action/exit cue, carry the narrative or committed-choice trigger, start pose, path or pose sequence, prop/contact anchors, end pose, and reduced-motion equivalent. Portray the part's event rather than assigning the same idle loop to every scene. Supporting/resting characters may intentionally stay still. Keep these directions mapped to existing content identities; they do not require a new runtime schema or extra story choices.

Inspect source art before choosing an effect. Confirm layer order and crop extensions; transparent character frame sizes, pivots, and baselines; prop idle/selected/completed appearances; masks/reflections; and protected character/action bounds against the shared production contract. Keep each handoff's `storyId`, `sceneId`, `compositionId`, `characterId`, `assetId`, `interactionSlotId`, and `reactionId` unchanged.

Honor the shared contract's mapping to existing runtime names, including `choiceSlotId` where already used; this handoff does not require a new runtime schema. Record source media sizes in pixels, anchors/protected bounds in declared scene design coordinates, and image pivots as normalized coordinates if that convention is used. Native window/fold bounds use logical layout units. Convert explicitly through the shared transform rather than mixing these units.

Aligned authored frames or articulated parts support acting such as a lift or wave. Small transforms suit breathing or a nod. Do not stretch a single idle image and describe it as a supplied action sequence. Keep feet and props anchored across frames; canvas alignment alone does not prove the character's silhouette and baseline remain stable. Start with supplied transparent PNG frames; verify runtime support before changing formats. If only flattened art exists, implement only supported motion and state the resulting limits. Missing masks, poses, or wider crops remain asset gaps rather than invented capabilities.

## Shared timing and comfort

Use semantic motion tokens instead of constants repeated per scene. These proposal values are starting targets to tune with real art and devices:

Shared timing tokens keep pacing coherent while each part uses its own narrative-specific choreography. Distinguish ambient loops, narrative cues, and committed-choice reactions; the session/coordinator controls their valid triggers and delivery rather than component mounts or narration replay. Durations may follow the actual authored action while remaining calm and nonblocking.

| Effect | Starting target | Presentation rule |
| --- | --- | --- |
| Main action halo | 4-second cycle | Vary glow intensity; keep contrast and touch bounds stable. |
| Clouds/water | 20–30-second overall loop | Drift distant layers; use masked textures/reflections and restrained local water flow. |
| Fireflies/lanterns | 6–10-second loops | Stagger bounded motion away from reading text and controls. |
| Breathing | 4–6-second cycle | Transform the torso/body around a fixed base; avoid sliding feet or scaling the whole scene. |
| Blink | Every 5–9 seconds | Use aligned eye overlays/frames and vary character idle timing. |
| Press feedback | 100 ms down, 180 ms return | Scale the visual child to 0.97 without overshoot; keep native hit bounds fixed. |
| Scene transition | 600–800 ms | Crossfade prepared scene layers after the coordinator's preload/commit requirements are satisfied. |
| Character response | About 1–2 seconds | Use available reaction poses; expose token-scoped visual status for coordinator-owned response narration. |

Use ease-in/ease-out for glows, linear scenery drift, and short ease-out for presses. Permit one main attention cue at a time. Reduce ambient activity under narration using coordinator-provided state; the renderer never starts or owns audio. Avoid flashing, camera shake, repeating reward bursts, and particles over choices. Reactions never introduce a timed precision requirement or automatic scene advance.

Use Skia for scenery and small bounded effects, with Reanimated/Worklets for visual timing and UI transforms. Start water with clipped texture movement and a reflection layer; add shaders only for a measured visual need. Keep a static-water fallback. The renderer does not preload/save as an independent navigation workflow: request or consume readiness through the existing coordinator and asset adapter.

## Reduced motion, cancellation, and lifetime

Effective motion requires both Gentle motion enabled and no OS reduced-motion preference. Otherwise retain each part's distinct static background and meaningful character outcome poses/action cues, with immediate or brief nonmoving feedback. Native choices, completion, and Next must work without waiting for disabled loops or reaction frames. Turning reduced motion on during a reaction must reach the shared contract's valid static/resolved presentation, not strand the session.

Use the production contract's reaction token and cancellation semantics; do not use `reactionId` alone as a unique playback occurrence. Ignore obsolete completion callbacks after replay, scene change, pause/interruption, or cancellation according to session policy. Resume or resolve visual work through coordinator state, never infer a new story transition from component remount.

Stop hidden, unmounted, and inactive clocks. Share clocks with offsets when useful instead of many JavaScript timers. Avoid React rerenders or SQLite writes per frame. Retain current-scene resources and needed next-scene assets; release unused textures, cancel delayed callbacks, cap particles, and bound shaders/blur areas.

Measure decoded texture memory rather than compressed file size. A 2048 × 2048 RGBA image alone occupies about 16 MiB before other resources. Measure frame pacing and audio continuity on baseline devices; 60 fps is a target, not evidence of performance. Reduce particles, blur, texture size, or shader complexity before sacrificing readable text or responsive controls.

## Reflow, coordinates, and native controls

Measure the current app window, safe areas, font scale, panel height, and keyboard. Proposal starting points are compact below 600 logical units; more scene space at 600–839; and optional side-by-side panes at 840+, around 60/40 with the reading pane capped near 480. Choose by content fit and available height. These are app design targets, not fixed Apple platform rules.

Reflow or scroll the reading panel at short heights or large text sizes; never shrink text to force a fit. Keep native touch targets at least 56 × 56 logical units with about 12 units separation. Body-text contrast remains at least 4.5:1 at the brightest glow state. Use live labels and noncolor progress indicators.

Apply the same scene-to-screen transform to art anchors and scenic hit bounds, including scale, translation, crop, and region offsets. Crop decorative scenery while protecting faces and actionable props. Native control equivalents remain reachable when the scenic tap is cropped, occluded, hard to target, or unavailable to assistive technology. Keep logical focus tied to stable semantic IDs across layout replacement.

Use measured separating/occluded fold bounds only when the native adapter exists. Book posture may separate scene and reading regions; tabletop places controls below the fold. When usable regions are too small, use a complete compact composition in the largest suitable unobstructed region. Without fold information, use ordinary responsive layout and never guess a hinge from width or model. This skill consumes fold information; it does not implement the native module.

Reflow must preserve session identity, committed choices, completion, narration clip/position, reading mode, pause state, reminder time, preview, and logical focus. Recomposition may replace visual resources and clocks as appropriate; it must not duplicate reactions, commits, or narration startup. Verify resize during an active reaction and pressed choice, not only an idle scene.
