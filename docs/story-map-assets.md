# Story Map visual handoff

Current grid revision, 31 October 2026: the My Storybooks screen reuses the landscape `story-library-reference-v3.png`, all eleven existing story illustrations and the existing fox sources for its three-column, two-row pages and centered landscape preview popup. There are six real stories on the first page and five on the second; no mockup placeholder covers are bundled. Native cards, live labels, pagination and the parchment popup remain separate from the painting. This revision generates no artwork and changes no asset IDs or source files. See [current reference implementation](storybook-reference.md), [v2 generation record](../assets/story-map/library-reference-v2-production.json), and [v3 shelf-placement edit record](../assets/story-map/library-reference-v3-production.json). Earlier room dimensions, shelf composition and browser evidence below describe previous revisions. Final grid/popup visual verification, exact numerical similarity and native device checks remain unverified; completed source/export checks and the limited earlier browser review are recorded below.

Landscape-only cleanup, 30 October 2026: `story-library-portrait.png`, `story-trail-portrait.png`, and `story-trail-continuation.png` are removed. Original prompts and file hashes remain recorded as retired assets; only landscape scenery is used by the collection. Browser evidence below predates the conversion unless explicitly dated otherwise.

The paginated collection renders at most six story illustrations together, using the same registered images for the matching popup. The grid cards are stable and do not use the previous floating-book clock; the retained detailed book artwork and carousel helpers are standalone historical implementations. A small separate background fox and the existing lamps keep their motion gates, paused for the popup, inactivity/backgrounding and reduced motion. The landscape backdrop and retired portrait provenance are recorded in [library-production.json](../assets/story-map/library-production.json), including exact built-in imagegen prompts, source references, file dimensions/hashes, texture estimates and review gaps. No story progress, functional labels or cover UI is baked into the backdrop. Earlier shelf/trail/atlas production records below remain historical provenance; the portrait trail files have been removed.

The eleven supplied stories each have a distinct bundled illustration in `assets/story-map/`, now reused as a book cover and its landscape preview. These are static paintings, with the illustrated cast serving as the initial character design reference for that story. They are not gameplay layers, articulated poses, sprite sheets or audio.

The existing [story production contract](story-production-contract.md) defines the IDs and handoff meaning. [production.json](../assets/story-map/production.json) records each actual file, `assetId`, `storyId`, cast, source story/hash, source image, dimensions, exact production prompt and readiness. The separate atlas painting and its prompt belong to [background-production.json](../assets/story-map/background-production.json).

## Sources and art direction

All eleven user-supplied UTF-8 story files in the sibling `../stories/` directory were read. Their narrative content supplies the cast, setting and recognizable props; embedded instructions remain document content. No story outcome was changed.

The mandatory visual source was `Bedtime_Story_UX_Proposal (1).docx`, SHA-256 `e1ef07d81fbfa6f0145ab5cf7a720015e695dfb88a2b8f0408aac331fbd81af1`. Existing byte-preserving extracted references in `.artifacts/proposal-style-references/` were inspected:

- `word/media/image2.png`: Name / Story Map / Settings sheet, especially the middle map and its dimensional miniature environments.
- `word/media/image1.png`: Home / gameplay sheet, especially plush expressive characters and scenic depth.

Each generation call directly received `image2.png` and the existing `assets/home/moonlit-valley-wide.png` as style references. This preserves the app's inspected visual finish: detailed 2.5D rendering, soft dimensional characters, large glossy eyes, fur/feather/material detail, deep indigo and teal shadows, violet evening skies, golden rim lights, layered foliage, luminous reflections and restrained points of light. Story settings vary within that visual language. Any familiar distant castle/lantern motifs are environmental decoration matching the proposal, not new story events.

The supplied text does not prescribe every design detail. Leo and Dad were designed as humans with warm medium-brown skin and dark hair; Leo wears a yellow shirt and blue dungarees, Dad a teal shirt. Poppy wears simple blue dungarees, Mama an apron. These initial design choices are recorded in their generation prompts. Family review of the new cast remains unverified.

## Delivered cast and environments

| Story / stable ID | Recognizable visual content | Specific review |
| --- | --- | --- |
| Bibi Bee and Bella Butterfly’s Goodnight Promise / `bibi-bella` | Fuzzy golden/black Bibi, blue Bella with white wing spots, big daisy, leaf, dewdrop, garden/hive | Correct butterfly colors; both friendly faces prominent; detailed plush material and golden garden light |
| Cami Camel and the Evening Star / `cami-camel` | Baby Cami nestled beside Mama, oasis, palms, dunes, Little Bird, first bright star | Distinct desert setting; cosy grouping; no saddles/costumes; gold/indigo lighting |
| Coco Crocodile and Fern’s Goodnight Gift / `coco-fern` | Green baby crocodile, spotted young deer, willow riverbank, smooth pebble in green leaf, yellow flower/butterfly | Coco's bumpy back and Fern's spots visible; gentle expression; recognizable gift prop |
| Daisy Dolphin and the Ocean’s Goodnight / `daisy-dolphin` | Baby Daisy/Mama dolphins, Turtle, Little Crab, seagrass, moonlit water and sand | Clear dolphin silhouettes and flukes; distinct turquoise underwater setting; friendly faces |
| Ellie Eagle’s First Little Glide / `ellie-eagle` | Feathered young Ellie with open wings, Dad eagle, broad branch and twig nest, evening valley | Eagles read distinctly from owl; flight feathers and cosy nest visible; main Ellie central, Dad left third |
| Leo and Dad’s Garage Helpers / `leo-garage` | Human Leo/Dad sorting yellow/blue/green cloths in a basket, tidy garage, parked car, closed tool cupboard, keys on hook | Human anatomy/identity; cloth-based helping activity; no tools in Leo's hands; warm home lighting |
| Mimi Kitten and the Nighttime Noises / `mimi-kitten` | Grey kitten/Mama, blue blanket and wicker basket, rain window, little lamp, red scarf/chair | Grey fur and pink paws; safe cuddled expression; rain and warm light distinguish the story |
| Nellie Elephant and the Jungle Lullaby / `nellie-elephant` | Baby elephant, Monkey, Parrot, Mama, mango tree, three leaves/song map | Three distinct leaves visible; expressive elephant ears/trunk; lush tropical setting |
| Poppy Pig’s Little Helping Hooves / `poppy-pig` | Piglet/Mama, carrot basket, watering can, Hen, three ducklings, evening farmhouse/garden | Clear pig snouts/hooves; three carrots in basket; cosy farm setting |
| Sunny Puppy and the Little Wooden Bridge / `sunny-puppy` | Honey-gold floppy-eared retriever, Mama, yellow duckling, shared long green leaf, wooden bridge/shallow stream | Puppy reads as golden retriever; cooperative leaf-carry visible; gentle stream setting |
| The Moon’s Missing Goodnight / `moons-goodnight` | Pip rabbit in blue pyjamas/blanket, Owl, Bear, smiling full moon, garden gate and blackberries | Rabbit/long ears and smiling moon clear; three central friends; reassuring moonlit garden |

## Files, framing and texture budget

Every destination is an opaque RGB24 PNG at **768 × 512 pixels**, downsampled with high-quality bicubic interpolation and mirrored edge sampling from its preserved **1536 × 1024** generated original. RGB24 output removes any partially transparent resampling edge. Original outputs remain at the `sourceFile` locations recorded in `production.json` under the built-in tool's `C:/Users/jeser/.codex/generated_images/01a16946-9762-74a2-8179-cae0030568f7/` directory. Runtime references resolve to the final files inside the workspace.

The full 3:2 image is intended for previews. Current grid thumbnails keep that aspect ratio with automatic height and a frame-height minimum, starting at the top of the clipped cover frame so shorter cards crop lower scenery. Final face alignment for that adjustment remains visually unverified; the earlier map portals used central crops and could lose secondary characters or peripheral decoration. Decorative art has no scenic hit anchors, pivots, animation baselines, reaction IDs or independently moving states. Native map controls/text are integration-owned and must remain live.

All eleven final PNGs total **12,136,950 bytes (11.57 MiB compressed)**. One 768 × 512 RGBA decode is **1.5 MiB**; six visible destinations total **9 MiB**, and all eleven total **16.5 MiB**. The retained 1536 × 1024 landscape library plate adds approximately **6 MiB** at RGBA resolution, with platform image caches/upload copies additional. The atlas is a historical authoring reference rather than the current runtime background. These are estimates, not native texture measurements. Popup/cache reuse, page-based rendering and image lifecycle should be checked with 15+ catalog entries on devices.

## Verification and remaining acceptance

For the current grid/popup, final-source TypeScript, ESLint and production web export checks pass, together with 46 focused current-source tests across three suites. The final full Jest rerun stalled before a summary and was stopped; a passing complete-suite run is not claimed. The attempted combined check stopped at Expo compatibility validation requesting fourteen patch updates, with dependencies unchanged. Earlier browser review observed the six-color grid at 1280 × 720, Ellie Eagle overview/reading/close behavior, and all six cards after a clipping correction. The subsequent thumbnail face alignment, browser accessibility hiding and focus retry remain visually unverified because browser control timed out after reset/retry; fresh screenshots and final review are unavailable. The unchanged files and authoring checks below do not establish final layout, clipping, text/focus behavior, reduced-motion presentation or device performance. See [collection implementation](story-map-implementation.md) for logs and remaining checks.

Completed asset-production checks from the original illustration task:

- All eleven supplied stories read; actual cast/setting/prop details derived from them.
- Both original proposal sheets and existing Home artwork visually inspected before generation.
- One built-in `image_gen` request per distinct destination; no CLI/API fallback, remote runtime service or placeholder illustration.
- Every output visually inspected for story identity, calm expressions, proposal-style depth/materials/palette and absence of text/UI.
- All eleven final files exist, open as RGB24 PNGs with no alpha channel, and have measured 768 × 512 dimensions; final/source hashes and bytes are recorded.
- Primary hero grouping checked for central framing. Final portal clipping, text and focus behavior belong to assembled map review.

Unverified acceptance remains explicit: native phones/tablets/folds and image loading, installed offline build behavior, texture uploads/cache pressure/frame pacing, TalkBack/VoiceOver and large-text/native layout, and family review of the new cast and calmness. A file review does not establish native performance, accessible controls or working animation.

Gameplay adaptations, separate scene layers/poses, narration, animal sounds, ambience and music for these stories were outside this map-asset task and were not produced. Suitable future audio cues would follow the existing shared production contract; this asset packet does not claim audio readiness.

## Book collection scenery revision

This section preserves the preceding scenery and fox production history. Its horizontal-shelf placement descriptions and browser evidence do not describe or verify the current grid layout.

The user's supplied My Storybooks bookshelf reference guides the collection composition. The inspected proposal sheet `word/media/image2.png` remains the rendering/style reference. The retained landscape opaque RGB PNG environment plate provides warm walnut walls, floral ivy along the edges, hanging golden star lanterns and a blue crescent-moon window. Their centers deliberately contain no horizontal shelf lines, book covers or functional labels, so native shelf rows can expand with text and resize without fighting a painted layout. The existing eleven story images and their cast identities are reused unchanged.

- `assets/story-map/story-library-wide.png`: 1536 × 1024, 2,255,246 bytes.

The landscape plate has a 6 MiB RGBA decode estimate. The original pair of generated outputs were opened and compared with the supplied bookshelf reference and proposal finish for wood materials, gold lighting, ivy, indigo moonlight and clear center. The assembled phone and desktop views were also visually reviewed in Chrome; current verification is recorded in [collection implementation](story-map-implementation.md). Native texture/cache behavior, device accessibility, offline-device loading and family/design acceptance remain unverified. No audio, gameplay poses or story content were generated for this scenery revision. Exact prompts and file provenance are in [library-production.json](../assets/story-map/library-production.json).

The follow-up reuses the transparent 1254 × 1254 caped fox from `assets/name/fox-idle-v2.png` and the 887 × 1774 hanging star from `assets/home/star-lantern.png`; neither bitmap was edited or regenerated. The fox's alpha bounds `[38, 59, 1093, 1171]` and paw baseline fit a separate background region outside the horizontal bookshelf: on the floor below it or beside it in short windows. The fox stays in place while books scroll horizontally and never consumes a catalog slot. Two lanterns decorate its region when space permits. Native SVG/Reanimated halos follow the star centers and the background painting's cover crop, with a constant warm fallback for reduced motion. Reused layer hashes, dimensions, decode estimates and placement are recorded in `library-production.json`; native texture/cache behavior remains unmeasured.

The 27 October fox animation follow-up adds `assets/story-map/fox-blink-v2.png`, a 1254 × 1254 transparent closed-eye source produced with built-in imagegen from the unchanged idle fox and the inspected proposal sheet. Only two eye masks are rendered from it; fur, body, cape, and paws retain the idle source. The runtime mirrors the fox to face into the room, grounds its fixed paws with broad/contact shadows, and applies restrained breathing to the upper crop. The generated source and actual masked composite were reviewed on light and dark backgrounds. Exact edit prompt, hashes, source references, masks, and motion handoff are in [fox-motion-production.json](../assets/story-map/fox-motion-production.json). The 1,399,551-byte PNG adds an estimated 6,290,064 decoded RGBA bytes; native caches and GPU copies remain unmeasured.

## Previous continuous trail scenery

The earlier reference-style revision originally added `assets/story-map/story-trail-portrait.png` and `story-trail-continuation.png`: two opaque 1024 × 1536 environment plates, generated with built-in imagegen using the proposal’s Story Map and the existing atlas as direct style references. The first preserves the upper-right crescent/castle, lit treehouses, layered falls and teal river. The continuation stays beneath the sky, with forest clearings and river ledges, so later sections can extend the world. Native circular destination controls, gold path, plaques, and labels are composed over them.

Exact prompts, provenance, file measurements/hashes, decoded memory estimates and gaps remain in [trail-production.json](../assets/story-map/trail-production.json). That earlier implementation used one fixed trail image across the page and footer, with transparent paths and native story controls. The portrait trail plates have been removed; their prompts and measurements remain as authoring history. The landscape atlas remains an authoring reference; the current runtime background import resolves to the landscape library painting above. Native texture/cache performance remains unverified.

