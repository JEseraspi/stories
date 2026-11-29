# Bundled assets

Screen scenery now targets landscape only. Nine former portrait scenery files were removed on 30 October 2026; their generation prompts, hashes, and retired status remain in production JSON as historical provenance. Tall transparent props, including the door and star lantern, remain valid reusable layers. See [landscape asset cleanup](../docs/landscape-implementation.md).

Name and Home ship generated, locally reviewed PNGs under `name/` and `home/`; see their `production.json` files for source hashes, exact generation prompts, IDs, and readiness. `src/content/nameAssets.ts` and `src/content/homeAssets.ts` use literal bundled imports. `fonts/` bundles Berkshire Swash Regular and Lora Regular/SemiBold/Bold with their OFL licenses and pinned source checksums; see [typography](../docs/typography.md). Asset locations:

| Folder | Future contents |
| --- | --- |
| `brand/` | Shared Moonlit Tales logo artwork and generation provenance |
| `loading/` | Bundled landscape fox/storybook loading scenery and generation provenance; progress and functional copy stay live |
| `backgrounds/` | Layered environment art extended for wide crops |
| `characters/` | Aligned transparent character frames and poses |
| `objects/` | Interactive props and their selected/completed appearances |
| `masks/` | Water, glow, clipping, and reflection masks |
| `effects/` | Particle sprites and repeatable effect textures |
| `fonts/` | Bundled storybook typography, licenses, and provenance |
| `audio/narration/` | Sentence-level narration, responses, and choice labels |
| `audio/music/` | Quiet music with clean loop boundaries |
| `audio/ambience/` | Environmental loops |
| `audio/effects/` | Brief interaction sounds |

No audio, playable-story media, or placeholder imagery is bundled. App icons/splash branding remain deferred. Future asset registration must use static imports or literal `require` paths and verify all initial story/voice assets work offline. Name/Home artwork and typography still need final visual acceptance in native builds.
