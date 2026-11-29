# Moonlit Tales project rules

- Read `techstack.md` and `docs/architecture.md` before changing architecture.
- Build landscape-only UI and scenery. Native launch defaults to landscape; do not add portrait layouts or screen assets. Adapt landscape compositions for short windows, safe areas, keyboard, and larger text.
- The current phase is architecture and tooling only. Do not add gameplay, product screens, sample story content, or asset generation unless the user requests implementation.
- Use Expo SDK-compatible dependencies through `npx expo install`; keep `package-lock.json` synchronized. Do not replace `@shopify/react-native-skia` with another Skia package or major version.
- Use `src/app/` for Router routes only. Put root provider composition in `src/providers/`; future session ownership must stay above route and compact/wide layout replacements.
- Keep the future reducer, guards, and domain contracts pure TypeScript in `src/game/`. No React, Expo, native, renderer, routing, or service imports in the engine. The session subfolder is the React integration boundary.
- Future side effects belong in service adapters and a serialized coordinator. Components must not independently save progress or start narration on mount. Guard duplicate choices and stale callbacks.
- Keep persistent progress, live session state, and visual animation state distinct. Reflow must preserve the active session.
- Use native accessible controls and live text; Skia is for scenery. Preserve playable reduced-motion behavior and alternatives to scenic taps.
- Keep the first release offline with bundled approved assets. Do not add accounts, remote AI, analytics, recording, or backend dependencies.
- `modules/fold-layout/` is a contract-only placeholder until native work is requested; never report it as working fold detection.
- Run `npm run check` for source/configuration changes and `npm run doctor` for dependency/native configuration changes. Add meaningful behavior tests with implemented features. Do not add placeholder tests or claim device validation from JavaScript checks.
- Record unverified native, visual, audio, and device checks explicitly. Do not change the source proposal or specification just to match an implementation shortcut.
- Story production tooling: use the project `story-creator` agent for end-to-end story planning/implementation, or the focused `create-story-assets`, `create-story-audio`, `animate-story-scene`, and `build-story-gameplay` skills for scoped work. They share `docs/story-production-contract.md` and `docs/story-verification.md`. Tooling creation is not a request to implement a story.
