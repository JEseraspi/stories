# Story production verification

This is the common acceptance reference for the Story Creator agent and all four production skills. Select checks for the feature actually being changed; do not turn a scoped asset, audio, or animation request into a complete app rebuild.

## Automated and inspectable behavior

| Area changed | Behaviors to verify |
| --- | --- |
| Content | Unique IDs, real text/media references, supported actions, intended core-scene count, every allowed branch can reach an ending |
| Scene-part direction | Every authored part and branch maps to its intended distinct background and narrative-specific character action or deliberate resting pose; revisited locations remain recognizable; generic backdrop/idle reuse does not hide missing coverage |
| Media | File existence/format, transparency/dimensions, character/frame alignment, declared units, complete required poses/states/clips; distinguish visual review from automated file checks |
| Audio authoring | All requested cue categories/voices/locales and exact spoken text covered; actual files decode; measured metadata and declared loop units; repeated loop seams auditioned; separate stems, consistent speech levels, no unintended speech/clipping/startling transients; provenance and readiness explicit |
| Choices/commits | Rapid/distinct repeated taps commit once; stale revisions are rejected; feedback waits for save success; retry resolves the same semantic selection |
| Story flow | Requested branches reach/rejoin the ending; scene progress and final-entry completion agree with map/checkpoints |
| Replay/restart | Speech replay has no semantic side effects; unfinished restart is confirmed; replay bookmarks retain completion history |
| Persistence | Independent stories, serialized writes, failed/ambiguous save, migrations, previous valid checkpoint, process recreation |
| Async/lifecycle | Stale scene/playback callback after navigation ignored; pause/background/Settings return preserves state and explicit resume |
| Input/accessibility | Scenic tap/native alternative equivalence; early choices and Read together; spoken preview differs from commit; screen-reader activation uses native conventions |
| Reflow | Narration, held press, reaction, and pause survive resize with state/preview/logical focus preserved; moved pressed targets do not activate |
| Motion off | Every required action/branch works without animation clocks or animation-completion callbacks |

For visual/animation work, compare the ordered part-to-background-and-action plan with assembled scenes or previews. Inspect part changes and branch outcomes: the correct background/poses appear, obsolete movement stops, and completed actions do not restart on reflow or narration replay. Review normal and reduced-motion presentation for story meaning. Distinct IDs or files alone do not prove visually different backgrounds or convincing movement; planning-only work verifies coverage and records production/visual checks as pending.

Test the pure engine without loading Skia/audio/native services. Use installed-version native mocks at the actual adapter boundary for component/integration tests. No-op mocks or a syntactically valid manifest are not evidence of working runtime services.

In this repository, run `npm run check` for source/config changes and `npm run doctor` for dependency/native configuration changes. When real behavior tests are introduced, ensure they are discovered and executed; the existing `--passWithNoTests` scaffold flag is not coverage. Run the actual content validator when introducing content, and implement missing validation within that content path when authorized implementation needs it. Do not invent a successful validation command.

Use `npm run bundle:check` when imports or bundling warrant it. A JavaScript/Hermes export is not a compiled native binary. Do not upgrade unrelated packages or force an SDK-breaking dependency downgrade as part of a story or tooling task. Report pre-existing compatibility/audit findings independently from the changed feature.

For skill/agent tooling changes, validate YAML/TOML, linked resources, trigger boundaries, and representative requests. Include a multi-part story with a revisited location, different character actions, and a resting beat to check that the guidance produces distinct background compositions and narrative-specific direction without requiring needless movement. No game tests, media generation, or product code are needed merely to demonstrate the tools.

## Native/device acceptance

For changes affecting these areas, verify them or explicitly mark them unverified:

- Small/large Android phones and iPhones in landscape, cold launch while the device is held upright, both landscape rotations, cutouts, keyboard where relevant, long names, and large text. Confirm the landscape request in a rebuilt installed binary; no portrait presentation is supported.
- Landscape Android tablets/iPads, resized windows and short heights, breakpoint transitions, readable and reachable controls. Record platform behavior when the operating system controls window dimensions.
- Fold posture changes, separating/occluded bounds, outer/inner display, missing-data fallback, and fresh-tap behavior after reflow. A contract-only fold module does not prove working fold support.
- TalkBack/VoiceOver and logical focus, keyboard/pointer when supported, stable touch sizing, text contrast throughout glow cycles.
- An installed release-like build in airplane mode, all requested stories/voice clips, speech replay, ducking/mute, interruptions, and no unexpected resume.
- Process recreation after selection, during reaction/response, and at Next; preserve the branch without repeating committed actions or skipping unheard narration.
- Character consistency/pose alignment, reaction quality, static reduced-motion presentation, loading/transition behavior, frame pacing, texture memory, and audio continuity.

Name the device/emulator/build and measured results when actually tested. Family review is needed to validate pacing, clarity, and calmness. Timing constants, file checks, and passing JavaScript tests do not establish those outcomes.

## Completion evidence

Report the requested story/scenes/branches or specialist artifact delivered, shared capabilities reused/added, missing assets and substitutes, checks/results, and concrete unverified behavior. A story is not visually/audio complete merely because its engine works. An asset set is not integrated merely because its files exist.

A planning-only or tooling-only request ends at that deliverable. Do not author playable story packs, build product screens, generate images/audio, or change runtime state to prove the process. Finish independent authorized work when a specific media/tool/device requirement blocks the remaining portion.

An audio cue sheet, narration script, waveform file check, or provider response is not evidence of an auditioned final sound pack. Mark clips missing or listening checks unverified when no capable generator, decoder, or playback tool is available. Verify mixing, interruptions, and seamless playback again in the target app; an authored loop or desktop audition does not establish native behavior.
