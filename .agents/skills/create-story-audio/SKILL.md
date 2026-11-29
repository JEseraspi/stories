---
name: create-story-audio
description: "Create or plan background music, animal sounds, environmental ambience, and narration from a user's story for Moonlit Tales. Use for audio production, cue sheets, voice/locale coverage, and local audio handoffs; exclude playback code, visual assets, and unrelated audio work."
---

# Story Audio

Turn the user's story into a calm, coherent sound atmosphere and usable local audio files: background music, animal noises, background/environmental noises, and narration. Use real authoring capabilities for each requested category; a prompt, script, or cue sheet is not a finished recording.

## Scope and shared inputs

Read project rules, `techstack.md`, `docs/architecture.md`, the relevant UX proposal, and the [shared production contract](../../../docs/story-production-contract.md). Inspect existing audio and its consumers. Reuse shared IDs and actual field names; do not create a competing runtime schema.

The user's story or idea is sufficient creative input. Derive an appropriate audio direction and cue list from its cast, locations, scenes, choices, and reactions. When no narration script exists, derive the spoken text from that story and its scene/choice brief without changing the outcomes. Coordinate narrative changes with Story Creator. Retain an exact supplied narration script; do not silently rewrite it to accommodate a generator.

Creating or editing this skill does not authorize audio generation. Planning/audit requests produce plans and inventories. An audio-creation request authorizes the requested clips and necessary production steps without an extra permission question for each missing sound. Produce only the requested story, categories, voices, and locales. Reuse suitable approved media.

Authoring-time generation must yield files for the offline release. Do not add runtime AI, network requests, remote speech, accounts, recording features, or provider dependencies to the game. Do not implement the audio coordinator, mixing runtime, persistence, native configuration, or player UI here.

## Plan cues and establish real capabilities

Create a cue sheet in the shared handoff format before production. Map each requested item to its `storyId`/`sceneId`, category, stable `assetId`, and relevant `reactionId` or `narrationId`. Include purpose, exact speech text where applicable, voice/locale, trigger/stop intent, one-shot/loop intent, and readiness. Cover branch responses and spoken choice labels as well as introductory narration when they are in scope. Identify reusable cues and intentional silence instead of filling every moment.

Align applicable cue triggers and transitions with the shared scene-part background and character-action plan, keeping the same part/action references. A distinct visual background does not require a new music track or a sound for every movement; preserve useful musical continuity and intentional silence.

Inspect the actually available tools, skills, installed authoring programs, and supplied recordings. Distinguish speech synthesis, music generation, animal/environmental sound generation, recording, editing, transcoding, and playback/inspection capabilities. Speech synthesis does not imply music or authentic animal-sound generation. Read current official/tool documentation for the selected capability; do not bake provider endpoints, model names, supported formats, or credentials into this skill.

When a needed capability is not exposed, use available plugin/provider discovery when relevant before concluding it is unavailable. Search/discovery does not authorize installation, account connection, credential changes, or paid operations; follow their actual scope and permissions without blocking independent work.

Use available authorized capabilities for each category. If a generator is missing, complete independent supported categories and deliver the blocked items' scripts, sound briefs, or generation prompts with their missing capability stated. Do not invent a tool, successful clip, or file path. An optional new provider connection/install is separate work; it is not a prerequisite for finishing the authorized plan or supported clips. Never upload private source recordings or personal data to an unrelated service merely because a cue is missing.

## Produce the requested categories

Read [authoring direction](references/audio-authoring.md) for the relevant production modes:

- **Background music:** Original, appropriately licensed instrumental beds with gentle dynamics and tested loopable passages. Preserve useful stems and leave space for speech.
- **Animal noises:** Gentle calls/vocalizations matched to the cast and scene, using a suitable sound tool, recording, or licensed source. Distinguish stylized effects from natural species recordings.
- **Background noises:** Sparse natural ambience such as water, breeze, leaves, or quiet nighttime insects, with controlled entrances and clean loops where needed.
- **Narration:** Consistent warm storyteller delivery, exact sentence/label/response scripts, requested voices/locales, real preview clips, and the recorded nickname fallback.

Keep music, ambience, discrete effects, and narration separately usable. Do not bake effects/music into speech or turn a full mixed soundtrack into the only deliverable. Give gameplay intended cue timing, fades, relative priority, and ducking requirements as handoff notes; gameplay owns their runtime execution and interruption policy.

## Verify and hand off

Read [delivery and audio verification](references/audio-delivery.md) when saving or reviewing audio. Store final project files under the established `assets/audio/music/`, `ambience/`, `effects/`, and `narration/` directories. Use actual project conventions for finer story/voice/locale organization. Keep masters and temporary drafts distinguishable from bundle-ready files. Asset-only work does not register runtime imports unless integration was requested.

Inspect the final decoded deliverables and record actual technical metadata, provenance, readiness, and measured loop information. Listen when playback/inspection tools are available and report listening gaps honestly. Check exact speech and coverage, sound continuity, unintended content, and comfort under speech. Apply [shared verification](../../../docs/story-verification.md) to the change; file inspection alone does not establish native playback, real-device loudness, ducking, or interruption behavior.

Return the cue/clip coverage, real output paths, common IDs, production/provenance records, checks performed, and missing or unverified items. Distinguish a planned clip, a generated draft, a reviewed file, and an integrated offline asset. A missing required recording remains a gap rather than successful silent playback.
