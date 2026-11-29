# Audio delivery and verification

Read when exporting, validating, or handing off real audio. Extend the shared production handoff with measured audio facts; this document is not a second runtime manifest schema.

## Files and records

Place final files in the existing project locations:

- `assets/audio/music/`: instrumental beds and available stems.
- `assets/audio/ambience/`: environmental loops/beds and related entrances/tails.
- `assets/audio/effects/`: animal calls and other discrete sound events.
- `assets/audio/narration/`: requested story/voice/locale sentence clips, labels, responses, previews, and fallback recordings.

Use existing filename and subdirectory conventions. Prefer stable descriptive names to random download names. Keep authoring masters/source sessions and failed/draft generations separate from intended bundle files, retaining reusable originals. Optimize only after checking the current runtime's actual supported formats; a filename extension does not establish codec support or correct contents.

Carry the following information in the shared cue/asset record where relevant:

| Item | Required meaning |
| --- | --- |
| Identity/bindings | Stable `assetId`, category, `storyId`, `sceneId`, and applicable `reactionId`/`narrationId`, sentence or label/response identity; retain existing runtime names |
| Actual source | Real relative output path for an existing file; otherwise missing/planned status without a fabricated usable path |
| Speech | Exact spoken script, corresponding text key, locale, `voiceId`/source narrator, pronunciation notes, fallback/preview role |
| Cue use | One-shot/loop, semantic trigger/stop intent, relative priority, intended fade/ducking notes; no independent gameplay rules |
| Technical facts | Measured duration, container/encoding, sample rate, channels, file bytes, and bit depth for formats where meaningful; optional measured peak/loudness with units and method |
| Loop | Actual measured start/end and explicit units, preferably sample indices plus sample rate; define whether end is exclusive and identify any separate intro/tail |
| Provenance | Supplied/generated/recorded/licensed source, tool/provider and settings actually used, prompt/script or production record, original/source identity, rights/usage terms checked and date where relevant |
| Readiness/evidence | Planned, missing/blocked, temporary/draft, reviewed final, or integrated using existing project vocabulary; list decode/listening/coverage/loop/device checks actually performed |

Do not fabricate duration, sample rate, loop coordinates, rights, or successful review. Preserve `unknown` or a clear unmeasured state when inspection is unavailable. A tool's advertised output setting is not proof of the exported file's actual encoding. Compressed bitrates are not PCM bit depth, and a codec without a meaningful exposed bit depth should be marked accordingly.

## Inspect the final deliverables

Use available local media tools to open and decode the actual exported files, including after conversion. Check file existence, nonempty decodable content, metadata, truncated exports, unintended silence, obvious clipping, discontinuities, and consistent intended channel layout. Retain a source master before destructive processing. Document conversions/resampling and recheck the converted result; renaming an extension is not transcoding.

Listen to the actual output when playback/inspection is available. Check exact script and pronunciation, stable narrator identity, intelligibility, natural sentence joins, absence of unintended speech/vocals, gentle entrances/tails, animal character consistency, and the requested setting. Listen with the intended bed and foreground sounds as an authoring preview when useful, preserving their separate deliverables. A preview mix does not implement runtime channel controls.

For loops, decode and audition several repeats from the final encoded file. Check the declared loop bounds are within duration, use the stated units, and match the actual region. Test musical/environmental continuity across the wrap, including codec padding or gaps introduced by export. A zero crossing, waveform check, or an `isLoop` flag alone does not prove a seamless loop. If the playback tools cannot seek/use explicit bounds, document that integration requirement; do not claim whole-file looping will honor arbitrary subregions automatically.

Check actual requested coverage: all scene sentences, choice labels, branch responses, previews, nickname fallback, locales/voices, loops, and reaction cues. Mark genuinely optional cues as optional in the brief rather than silently omitting required clips. A replacement recording that changes speech or duration needs its shared record updated; changed sentence identity may affect future checkpoints and must be coordinated with gameplay.

## Capability gaps and handoff

If only text or prompts can be produced for a category, return those with blocked clip IDs and the specific missing generation capability. If decoding works but listening is unavailable, state technical inspection passed and audible quality remains unreviewed. Do not call prompts rendered files, temporary audio approved final, or a generated file integrated playback.

Pass gameplay actual file paths/IDs, voice/locale coverage, sentence boundaries, reaction ordering, looping requirements, and ducking/fade intent. Its coordinator owns separate channels, music reduction under narration, mute, voice previews/changes, stale callbacks, explicit resume, and Goodnight fades. Animation receives shared `reactionId` timing information; it must not own narration or semantic progression.

Use the shared verification requirements for requested integration. An installed release-like build in airplane mode must eventually prove bundled availability, format decoding, speech/effects/music continuity, volume controls, ducking, interruptions, and explicit resume. Asset file checks do not establish those results. State native/device playback, real playback levels, family comfort/pacing, and runtime coordination as unverified until actually checked.
