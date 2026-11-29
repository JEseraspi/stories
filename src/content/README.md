# Bundled content

`stories/bibiBella.ts` contains the first versioned declarative story graph with a typed static export. Its English prose lives in `locales/en/bibiBella.ts`, independently from scene outcomes. `bibiBellaAssets.ts` and `bibiBellaAudio.ts` register bundled artwork and recorded files through literal requires. Production/provenance records live beside the actual assets. Other locale and registry files serve the existing Name, Home, Settings and Story Map pages.

Use stable story, scene, interaction-slot, asset, and narration IDs. Keep prose outside branch logic. Do not evaluate executable strings or derive arbitrary asset paths. The session validates the first story’s graph, actual composition/reaction registrations, localized text and media coverage before play.
