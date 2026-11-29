---
name: animate-story-scene
description: "Implement or plan calm Skia/Reanimated story scenery, character reactions, scene transitions, and responsive visual placement in Moonlit Tales. Use for animation, frame alignment, reduced motion, and scene hit-bound mapping; use the asset skill for image production and the gameplay skill for branches, narration, and saves."
---

# Animate Story Scene

Turn approved layers, poses, and interaction cues into a calm illustrated scene. Keep animation replaceable without changing story outcomes or resetting the live session.

## Establish scope and inputs

Read the project's `AGENTS.md`, `techstack.md`, `docs/architecture.md`, and relevant scene brief. Read the shared [production contract](../../../docs/story-production-contract.md) before wiring visual handoffs; reuse its IDs, composition metadata, reaction tokens, and cancellation rules. Read [motion and presentation](references/motion-and-presentation.md) when choosing timings, frames, effects, or adaptive placement.

Inspect actual source, asset manifests, and installed dependencies. Documentation status is context; confirm which renderer, session commands, and layout adapters exist. This skill's creation or review authorizes no game implementation. A request to implement animation authorizes the requested scene and necessary shared support within project rules.

Required inputs are the scene/composition IDs, the shared contract's ordered per-part background and character-action mapping with triggers/end poses/static equivalents, available layers and poses, logical design size, pivots/baselines/anchors/protected bounds, intended reactions, and native control equivalents. Reuse existing contracts. If inputs are incomplete, identify the affected action, available substitute, and fidelity limitation; continue work independent of that gap. Use placeholders only when authorized. A flattened illustration is a composition reference, not a complete animation pack. Route asset production to `$create-story-assets`; do not silently generate or invent missing frames.

## Implement presentation

- Put scenery, effects, and character reactions in `src/scenes/`; put reusable window/region transforms in `src/layout/`. Use the installed Expo-compatible `@shopify/react-native-skia`, Reanimated, and Worklets. Preserve the installed major versions; use `npx expo install` and synchronize the lockfile if a dependency change is necessary.
- Consume committed semantic state and session-issued reaction requests. Keep clocks, interpolation, particles, and frame selection in presentation. Components do not save, start narration on mount, advance a branch, or own the session. Coordinate gameplay integration through `$build-story-gameplay`.
- Select each part's distinct authored background and character direction from the current story state and accepted outcome. Movement must express that part's narrative event using its real poses/parts; ambient loops supplement acting. Preserve intentional stillness for resting beats. Do not apply one generic movement across the story, invent unsupported actions, or replay completed actions on remount, reflow, or narration replay.
- Associate reaction completion with the shared current token and ignore cancelled/stale work. Cancel visual work on scene replacement and session cancellation. Visual completion must not be the sole condition for a choice, scene completion, or continuation: disabled, skipped, interrupted, and failed animation need the shared coordinator's valid resolution path.
- Keep text and controls as native accessible components. Use one scene-to-screen transform for artwork, anchors, and scenic hit bounds; preserve fixed native activation areas during press animation and mirror required scenic actions with native controls.
- Recompute composition for the current window and usable fold regions without replacing session ownership or restarting narration. `modules/fold-layout/` is contract-only until native work is explicitly requested and implemented; ordinary responsive layout remains the fallback.
- Apply reduced motion as a playable presentation mode, stop inactive clocks, and bound retained media/effects. Use the detailed reference for comfort and resource rules.

## Verify and hand off

Use the shared [verification guide](../../../docs/story-verification.md) for checks appropriate to the change. Test meaningful behavior such as cancelled reactions, reduced-motion continuation, and transform/hit-bound agreement when implemented; do not add placeholder tests. Run the repository's required source/dependency checks.

Inspect part changes, branches, and revisited locations against the ordered plan: the intended background/action is selected, obsolete movement stops, and static reduced-motion poses preserve the narrative meaning. Distinct IDs alone do not establish visual variety or action fidelity.

Return the implemented or planned scene/composition/reaction IDs, affected assets and anchors, supported motion modes, integration expectations, and concrete missing assets. Distinguish passing code checks from visual, native, accessibility, audio-continuity, fold, and performance checks still needing devices. Do not claim working hinge detection from a type contract or animation fidelity from a JavaScript bundle.
