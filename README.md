# Moonlit Tales

The app now opens in landscape and uses landscape UI throughout. Portrait screen assets and layout branches are removed. Rebuild installed development clients to apply the native orientation configuration; browser previews use the current window size. See [landscape support and remaining device checks](docs/landscape-implementation.md).

Native Moonlit Tales project for the offline bedtime story app described in [techstack.md](techstack.md).

First launch opens the illustrated Name page with a treehouse welcome, animated fox, native nickname form, and local profile saving. Returning users open personalized Home. Play game opens My Storybooks, a landscape library with two pages of books. **Bibi & Bella’s Goodnight Promise** is now playable: four illustrated scenes, eight kind choices, animated characters, bundled read-aloud audio, saved progress, pause and Goodnight. Choose Bibi & Bella, then Start story or Continue story. The other ten books remain previews. See [first story](docs/bibi-bella-story.md), [player integration](docs/story-player-implementation.md), [Name](docs/name-implementation.md), and [Home](docs/home-implementation.md). Fold detection remains deferred.

## Development

Use Node.js 22 LTS (22.16 or later) or 24 LTS and npm. The project uses Expo SDK 58, React Native, and strict TypeScript; native dependency versions are managed with `npx expo install` and recorded in `package-lock.json`.

```sh
npm ci
npm run check
npm run doctor
```

This is a development-client project. After building and installing a development client:

```sh
npm start
```

For a local Android build with Android Studio configured, run `npm run android`. Local iOS builds use `npm run ios` on macOS with Xcode. See [development setup](docs/development.md) for EAS builds from Windows and remaining account setup.

For a local browser preview in Chrome or Edge:

```sh
npm run web
```

Open the localhost URL printed by Expo (normally port 8081, or the next available port). Browser support uses the same Name/Home screens and Skia artwork with local CanvasKit. Browser profiles use localStorage; native profiles use SQLite. `npm run bundle:web` validates the production web export; no hosting or deployment is needed. Browser checks do not replace native-device acceptance.

## Architecture

| Path | Responsibility |
| --- | --- |
| `src/app/` | Expo Router entry points and first-launch/returning selection. |
| `src/providers/` | Root safe-area and profile providers above all routes. |
| `src/game/` | Pure contracts, story engine/validation, and a separate React session boundary. |
| `src/content/` | Versioned story graph, localized text, literal image and narration registries. |
| `src/scenes/` | Name/Home Skia layers, reactions, and lifecycle/motion helpers. |
| `src/ui/` | Native Name form, Home controls, overlays, and resting presentation. |
| `src/layout/` | Adaptive compositions and cover transforms. |
| `src/services/` | Serialized profile/settings, welcome music, story progress and narration adapters. |
| `modules/fold-layout/` | Fold adapter contract and native integration plan; no native implementation. |
| `assets/` | Bundled Name/Home art, piano-and-strings loop, and production/provenance records. |
| `tests/` | Profile, welcome flow, Home behavior, motion, reflow, and composition tests. |
| `docs/` | Architecture decisions, setup instructions, and deferred work. |

Read [architecture](docs/architecture.md), [foundation status](docs/foundation-status.md), and [verification](tests/README.md) before implementing a milestone. `techstack.md` remains the product and architecture specification.

## Story production tools

The project [Story Creator agent](.codex/agents/story-creator.toml) coordinates story briefs, scene/branch planning, media readiness, and integration. These tools produced the first Bibi & Bella adaptation. It selects the focused skill needed for each part of the work:

| Skill | Scope |
| --- | --- |
| [create-story-assets](.agents/skills/create-story-assets/SKILL.md) | Design and generate characters, scenes/layers, poses, and props from the user's story, matching the design samples embedded in the Word UX proposal; also audit/prepare existing assets. |
| [create-story-audio](.agents/skills/create-story-audio/SKILL.md) | Create or prepare background music, animal noises, environmental ambience, and narration, with cue sheets and offline clip handoffs. |
| [animate-story-scene](.agents/skills/animate-story-scene/SKILL.md) | Implement Skia/Reanimated scenery and reactions with reduced motion and adaptive placement. |
| [build-story-gameplay](.agents/skills/build-story-gameplay/SKILL.md) | Implement authored interactions, guarded choices, narration/save coordination, and recovery. |

They use one [production contract](docs/story-production-contract.md) for IDs, units, media/reaction handoffs, and ownership, plus common [verification criteria](docs/story-verification.md). These are project-scoped tools; copy the repository's shared documents with them if reusing the workflow elsewhere. The previous combined `implement-interactive-story` skill has been retired.

Example requests:

```text
Use the story-creator agent to plan Cloud Garden. Do not implement it yet.
Use $create-story-assets to create the characters and scene assets for this story, matching the samples in the Word UX proposal: [story].
Use $create-story-audio to create background music, animal sounds, ambience, and narration for this story: [story].
Use $animate-story-scene to implement the requested animation using supplied layers.
Use $build-story-gameplay to implement the requested story choices and recovery.
```

Custom agent discovery follows the [official OpenAI configuration](https://learn.chatgpt.com/docs/agent-configuration/subagents); skill discovery follows the [OpenAI skills guide](https://learn.chatgpt.com/docs/build-skills). If new tooling does not appear in the client, restart Codex. Creating these instructions does not produce any game code, story packs, or media.

Audio authoring selects real tools by capability; adding the skill does not install a music, sound-effect, or speech generator. Unsupported production is reported with a completed cue/script handoff and the missing clips identified. The game uses bundled local files through its session-owned audio coordinator.

## Scope

Installed packages do not imply implemented capabilities. Name/Home share a bundled original piano-and-strings loop; the first story uses one separately bundled synthesized English voice and intentional quiet. Story recovery/progress and narration are implemented for Bibi & Bella. A second story voice, bedtime timer coordination, other playable books and fold detection remain deferred. Native visuals/audio, installed offline behavior, accessibility, performance, voice comfort and child clarity/pacing still require review. Name pronunciation audio is pending. No backend, API key, account, or environment variables are required by the app runtime.
