---
name: build-story-gameplay
description: "Build or plan authored story choices, interaction guards, accessible controls, narration coordination, checkpoints, and recovery in Moonlit Tales. Use for playable bedtime story behavior or changes to an existing story player; exclude prose-only writing, asset generation, animation-only work, and unrelated game engines."
---

# Build Story Gameplay

Turn an approved story handoff into reliable player behavior within the existing Expo/React Native architecture. Keep authored decisions, narration, and recovery consistent across scenery, native controls, and session interruptions.

## Establish scope and inputs

Creating or editing this skill is tooling work, not authorization to implement a game. A planning request produces a gameplay design. An implementation request covers the requested story or feature and the shared support it actually needs; do not expand it into an app rewrite.

Read project rules, `techstack.md`, `docs/architecture.md`, the relevant UX proposal, and [the shared production contract](../../../docs/story-production-contract.md). Inspect actual content, engine/session, services, native UI, and tests rather than inferring implemented capabilities from architecture plans. Preserve existing runtime names and schemas: the handoff's `interactionSlotId` maps to `choiceSlotId` where that is the current domain name.

Use the requested story brief or coordinating agent's handoff to establish:

- Story/scene identities, content version, interaction slots, choice outcomes, branch destinations, and completion semantics.
- Localized labels/text, narration IDs with available voice/locale clips, and reading modes.
- Ordered scene-part mappings to composition/background, character actions, and reaction IDs supplied by asset and animation work, including narrative triggers, actual readiness, and static reduced-motion presentation.
- Native alternatives to each scenic interaction, save boundaries, and existing checkpoint compatibility.

Resolve missing design choices from approved context when possible. Surface absent art/audio and unsupported interactions explicitly. Do not generate assets, replace narration with a remote service, or claim an unavailable adapter works. Reuse shared IDs and the existing production content model; the handoff is documentation, not a second runtime schema.

## Author and integrate behavior

Read [gameplay, narration, and recovery](references/gameplay-and-recovery.md) before changing player phases, guards, playback, saves, or lifecycle behavior.

Model outcomes declaratively in `src/content/stories/` with text keys in `src/content/locales/`. Keep reducers, guards, events, commands, and validation in pure TypeScript under `src/game/` outside `session/`. Reuse existing interaction primitives; introduce a shared primitive only when the requested behavior needs it. Neither cast nor scene count is universal: follow the actual brief and original release requirements only where applicable.

Integrate through `src/game/session/` and injected `src/services/` adapters, composed once through `src/providers/`. The session owns serialized commit/playback/reaction coordination above routes and layout replacement. Keep `src/app/` for routes; scenes and branches are player state. Native controls and live text belong in `src/ui/`; `src/scenes/` receives visual requests and reports token-correlated results without owning semantic progression.

Select each part's authored background and character direction from the active story state and accepted outcomes. Reuse existing content identities/fields; presentation parts do not automatically become new choice slots, checkpoints, or routes. Distinguish narrative cues from committed-choice reactions and prevent completed actions from restarting on reflow, remount, or narration replay. Keep choreography in presentation and ordering/cancellation in the coordinator.

Commit an accepted choice and its effects before requesting its reaction, response narration, or navigation. Protect the same semantic interaction against repeated taps from both scenic and native inputs, concurrent commands, retries, and stale callbacks. Reaction timing, animation completion, component mounts, and layout changes must not independently select choices, save progress, or advance the story.

Provide a complete native control path with stable labels, logical focus, and large forgiving targets. Honor read-together mode, early choice reveal, spoken choice help, screen-reader activation, reduced motion, deliberate Next, and a peaceful ending. Coordinate narration and checkpoints through the shared session rather than adding screen-owned audio players or persistence effects.

When needed for an explicitly requested first implementation, establish the smallest real engine/session/service support and prove one end-to-end interaction before expanding content. Keep missing services visible as gaps; do not hide them behind successful no-op adapters. Creating this skill does not start that implementation.

## Outputs and verification

For planning, return scene behavior, branch effects, native/scenic action mapping, narration order, recovery boundaries, and concrete integration gaps using the shared IDs. For implementation, provide versioned content and the necessary engine/session/service/native-control changes, meaningful behavior tests, and a handoff of reaction requests and cancellation expectations to animation work. Do not independently create a renderer or generate asset packs.

Use [the shared verification requirements](../../../docs/story-verification.md) for checks appropriate to the change. Report the implemented scope, actual verification results, asset/service gaps, and native, visual, audio, accessibility, offline, or device checks still unverified. Distinguish historical completion from live ending playback and current replay progress in both implementation and handoff.
