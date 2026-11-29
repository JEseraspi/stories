# Preparing assets for interactive scenes

Read this when converting a scene brief into production files or generation requests. Use the shared production contract for record fields and coordinate conventions; this reference explains visual preparation decisions.

## Proposal style checks

Use the actual embedded design samples in `Bedtime_Story_UX_Proposal (1).docx` as the mandatory visual reference, including for a new story or character. Extract the images, inspect them with an image viewer, and record the source document/hash plus embedded entry and extracted filename. Do not infer the finish from proposal text, memory, or an unrelated reference. There is no external design-service prerequisite.

From the project root, run the extraction helper using an available Python interpreter, for example:

```sh
python .agents/skills/create-story-assets/scripts/extract_proposal_references.py
```

On Windows an available `py -3` launcher can replace `python`. The helper uses only the standard library, preserves the document and embedded image bytes, and writes references plus `manifest.json` under `.artifacts/proposal-style-references/`. Existing differing image files are not overwritten; use a new output directory for another revision. Read the manifest and open the relevant extracted images before generating anything.

The supplied document currently contains two composite samples: `word/media/image1.png` shows Home and Story Gameplay; `word/media/image2.png` shows Name, Story Map, and Settings. These are document illustration sheets, not individual production layers. Discover the current entries again if the document changes. Do not invent page numbers or treat an extracted sheet as a ready-to-animate asset pack.

The inspected samples show richly detailed environments with deep indigo/teal night colors, warm golden light and reflections, softly rendered dimensional characters with expressive eyes and detailed fur/feathers, layered scenic depth, luminous gold trim, jewel-toned controls, and cream reading panels. This description helps identify the intended finish; the actual images remain the authority.

Preserve these attributes as shown in the samples:

- Palette, saturation, tonal range, contrast, and light/shadow colors.
- Painting/rendering technique, texture, edge softness, shading, and material finish.
- Character stylization and proportions, silhouette treatment, facial rendering, detailing, and the established identity of recurring characters across poses.
- Lighting direction, moonlight/rim light, shadow softness, glow color/intensity, and sparkle treatment.
- Camera perspective, scenic depth, environmental detail density, and decorative shapes.
- Illustrated panel/button materials, ornamentation, and icon treatment where asset work includes them; functional labels and text remain live native UI.

Carry the inspected document samples into the generation/editing tool as style references, together with newly authored character references for identity. New subjects, poses, or settings must look like they belong to the same design system. Vary story content as requested while preserving the samples' rendering, lighting/material treatment, detailing, and visual finish. Story-specific colors should fit the same visual language rather than introduce a different art style.

Compare each asset and a representative assembled composition side by side with the relevant sample, at intended display sizes. Correct observed style drift before marking a deliverable ready. Technical preparation such as transparency, separating layers, or extending a crop must preserve the appearance of the assembled design. If a comparison cannot be performed, report that fidelity remains unverified; do not label the result an exact match. Missing or conflicting references block only the visual production that depends on them, not independent planning or file inventory.

## Scene layers

Prepare a visibly distinct background composition for every authored scene part using the shared contract's breakdown. Let its setting, story event, time/weather when relevant, and action props determine the view and environmental state. Revisited locations retain recognizable landmarks but use an intentional narrative-appropriate change in view, staging, or state. Reuse source layers where suitable; renamed copies or token tint changes do not satisfy distinct backgrounds.

Separate layers according to what must move, be occluded, or change independently. Typical layers are sky, distant scenery, midground, water/reflections, foreground, characters, actionable props, and effect masks. Do not require every scene to use every layer. Include enough overscan for the agreed compact/wide framing and small ambient movement; preserve important faces and active objects in protected bounds.

Avoid painted seams or shadows that reveal a removed character or prop. A prop the player picks up needs clean scenery underneath it. An object that passes behind scenery needs a separate occluder or mask. Water and glow effects may need isolated reflection, clipping, or emission masks rather than a new full-background image per state.

Keep art style, materials, and spatial/lighting continuity coherent across the packet. Author camera view, horizon, light, and palette for each part as its narrative requires, preserving the proposal's visual styling. Depth comes from authored layer scale and restrained movement; do not introduce real-time 3D or a free-camera requirement.

## Characters and reactions

Derive the cast and appearances from the user's story, then create a character reference that makes identity checkable across poses: face, silhouette, proportions, distinctive markings, clothing where relevant, and material. Keep each new design in the document samples' styling. Generate or prepare reactions against that created reference and the required camera view. Do not require the user to supply finished character sheets, or force the original fox/owl cast into a newly authored story.

Related pose/frame files should share logical size, consistent pixel density, camera scale, pivot, and grounded baseline. Leave sufficient padding for the whole motion. Record visible bounds and anchors so animation can place them without guessing. If frames are trimmed or atlased, retain offsets and source dimensions in the established format.

A blink can use aligned eye overlays or full frames. A wave, reach, carry, lift, or tuck needs suitable authored poses, frames, or separately usable parts. Small transforms can support breathing and nods; stretching one idle painting is not an authored action. Note which side holds a prop and where character/prop anchors meet.

For each part's visible cast, map narrative actions to start/end poses, the path or pose sequence, relevant contact/prop anchors, and the intended trigger. Supply the poses/parts that animation needs to portray that action and its static reduced-motion equivalent. Generic breathing/blinking can supplement acting but cannot substitute for a narrated reach, walk, or carry. Listening, sleeping, or resting may deliberately remain still; record that direction instead of inventing activity.

Review a pose sequence together for silhouette, facial consistency, frame alignment, and unwanted scale drift. Record the intended frame order, loop boundaries, and reaction endpoints as handoff information; animation timing remains the animation skill's responsibility.

## Props, transparency, and overlays

Provide only states the scene needs, such as idle, selected, held, placed, or completed. Link them to the existing semantic interaction and reaction identities. Do not bake a glow that needs independent pulsing or a functional choice label into the prop image.

Request actual transparent backgrounds for isolated characters, props, and overlays. Check alpha instead of accepting a painted checkerboard or flat color as transparency. Inspect edge halos, clipped ears/hands, stray opaque pixels, and soft shadows against both bright and dark scenery. Preserve source alpha during edits.

Keep independently rendered masks/overlays aligned with their source dimensions and anchors. For atlas delivery, verify frame rectangles and padding; do not label an uncut multi-pose concept sheet a runtime-ready sprite sequence.

## Audio handoff

Identify scene-specific music, animal sounds, environmental ambience, and narration needs, including choice/response lines and preview clips. Keep `assetId`, `narrationId`, text keys, locale/voice, and reaction/scene associations consistent with the shared handoff. Route audio creation, cleanup, listening checks, and export through `$create-story-audio`; visual asset work does not imply that missing clips were produced. Keep physical reaction events and sound cues aligned without baking sound into visual media or taking over runtime playback.
