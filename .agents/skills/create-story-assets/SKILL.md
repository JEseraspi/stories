---
name: create-story-assets
description: "Create character designs, scene layers, poses, props, and visual asset handoffs from a user's story, matching the design samples embedded in the Moonlit Tales Word UX proposal. Also use for asset audits/planning; exclude gameplay code, animation implementation, and unrelated standalone illustrations."
---

# Story Assets

Turn a user's story into consistent character designs and usable scene assets that support the requested interactions. Match the visual styling of the design samples embedded in `Bedtime_Story_UX_Proposal (1).docx`. A flattened sample guides the intended finish; it is not a complete animation asset pack.

## Scope and inputs

Read the project's `AGENTS.md`, `techstack.md`, `docs/architecture.md`, relevant UX proposal, and [shared production contract](../../../docs/story-production-contract.md). Use that contract's IDs, versions, scene briefs, asset records, and handoff fields; do not introduce a competing manifest schema. Inspect existing artwork and its actual consumers before proposing replacements.

The user's story or story idea and explicit constraints are sufficient creative input. Derive the cast, character appearances, settings, scene compositions, props, and required reaction poses from that story. Develop a scene breakdown and asset list in the shared handoff format. Follow an existing breakdown when supplied; coordinate narrative decisions through the Story Creator agent without changing authored outcomes arbitrarily. Finished character sheets, scene artwork, or separate design files are optional inputs, not prerequisites.

Creating or editing this skill does not authorize producing game assets. An audit/planning request produces an inventory and production plan. Submitting a story for asset creation authorizes designing and generating the visual assets that request needs, without a separate request for each missing character or scene. Reuse suitable existing approved assets and preserve them unless replacement is requested; absent finished artwork is production work, not a blocker. Do not implement routes, animation, engine logic, narration playback, saving, or native configuration here.

## Match the Word proposal's design samples

The design samples embedded in the local `Bedtime_Story_UX_Proposal (1).docx` are the visual source of truth. Match their styling exactly across generated, edited, and newly introduced visual story assets. The user's story determines the depicted content; the proposal determines its rendering and design styling. A new cast, species, setting, or prop must look like it belongs to that same illustrated world. Do not replace the samples with a loosely similar storybook style.

Extract and visually inspect the document's embedded images before production; reading its text alone is insufficient. Use [scripts/extract_proposal_references.py](scripts/extract_proposal_references.py) with an available Python interpreter to copy the original image bytes and record their document locations. Read the [proposal style checks](references/asset-preparation.md#proposal-style-checks), then use the inspected sample images as direct references throughout generation and editing. The local Word document is sufficient; external design tools, accounts, and links are not required.

If the document or its embedded images are unavailable, identify that concrete source gap and request the document or those sample images, while continuing independent story breakdown/inventory work. Do not request finished character art just because a new story introduces a new cast. Do not invent references or claim an exact style match without visual comparison.

## Audit and plan

- Inspect real files rather than inferring availability from names or proposal images. Record missing files and set readiness status using the shared contract's vocabulary.
- Establish a compact art bible from the inspected proposal samples: character stylization and materials, scale, camera angle, palette, lighting, and scenic depth. Preserve existing character identity for an extension; design a new cast from the user's story while retaining the samples' styling.
- Cover every narrative part with the shared contract's ordered background/action plan. Author a distinct background composition and the poses/parts needed for its story-specific character actions; a revisited location needs an intentional new view or state with recognizable continuity. Reuse suitable layers while avoiding one unchanged backdrop and generic idle pose across the story. Include deliberate still poses for resting beats.
- Use the embedded samples to resolve the exact finish of the UX proposal's 2.5D storybook direction. Functional labels, narrative text, choice buttons, and focus indicators stay native and live; do not copy baked sample labels into production scenery.
- Split the composition into independently drawable layers and required character/prop states. Include protected faces/action props, crop-safe decoration, anchors, and compact/wide framing. Read [asset preparation](references/asset-preparation.md) when preparing or generating files.
- Identify the exact missing pose, layer, mask, or clip that limits a reaction. Do not promise a wave, lift, or articulated action from one idle image. Temporary substitutes must be permitted by the task and visibly identified in the handoff.

## Produce only the requested assets

Use the available **imagegen** skill for raster generation, edits, and transparent cutouts. Read its current instructions and follow its tool and save-path rules. Use the inspected document samples as style references. For a new cast, create consistent character reference designs first, then reuse those references alongside the document samples for scene layers, poses, and props. New character designs should express the user's story rather than duplicate the proposal's fox/owl by default. Inspect local edit targets before editing, and prefer an existing editable vector/source format when the requested output belongs to that system.

Produce coherent environment layers, aligned character poses/frames, prop states, and effect masks for the agreed scene packet. Keep distinct asset requests explicit; do not mistake a contact sheet or a single composite for separately usable production files. Inspect each result and make targeted corrections for drift or missing content.

Identify the music, animal calls, ambience, and narration associated with the visual brief, then hand their story/scene/reaction and clip IDs to the [Audio Creation skill](../create-story-audio/SKILL.md), `$create-story-audio`. That skill owns sound authoring and audio preparation when requested. Image generation does not produce audio; do not invent clips, add remote services, or silently replace recordings with runtime speech.

Store project-bound final files in the repository's established asset locations and update the design handoff records. Asset-only work does not register runtime imports or alter source code unless integration is part of the request. Keep approved source material and final deliverables distinguishable from discarded drafts.

## Validate and hand off

Follow [shared verification](../../../docs/story-verification.md) for the actual change. Compare results side by side with the inspected document samples at intended display sizes and correct styling differences before marking assets ready. Check every scene part's background and action coverage against the narrative, including branch variations and revisited locations. Check that every requested file exists and opens; verify dimensions, alpha edges, alignment, cropping, layer order, consistent character identity, and the required states. Review transparent assets over both light and dark backgrounds. Estimate decoded texture cost, including all frames, rather than judging only compressed bytes.

Deliver the requested inventory/production packet with shared-contract asset records and readiness status. Include the source document/hash and embedded image entries actually inspected; for produced assets, also include created character references, art bible, saved paths, and generation prompt records as applicable. Carry the ordered scene-part-to-background/layers-and-character-action mapping, including deliberate resting poses and any missing coverage. Give animation the aligned poses, pivots/baselines, masks, and `reactionId` mapping; give gameplay the semantic action anchors and available `assetId`/`narrationId` coverage. Use shared IDs without assigning runtime behavior or changing authored branch outcomes.

Report concrete gaps and substitutions, checks actually performed, and visual/device/audio checks still unverified. A reviewed asset packet does not establish working animation, accessible hit areas, or device performance.
