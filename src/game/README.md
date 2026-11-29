# Story engine boundary

`profile.ts` implements the pure child-profile contract and grapheme-aware nickname validation. `storyTypes.ts` and `storyEngine.ts` now implement the first story’s pure graph/checkpoint contracts, guarded state proposals, content validation and restoration validation. The older reserved subdirectories below are not separate implemented engines.

- `reducer/`: future state/event-to-proposal logic; no side effects.
- `guards/`: future duplicate-action, revision, and stale-event checks.
- `commands/`: future serializable side-effect descriptions; execution belongs at the session/service boundary.
- `validation/`: future declarative content validation, without native imports.
- `session/`: the implemented React story provider, mounted by `src/providers/AppProviders.tsx` above Router/layout replacement; its serialized coordinator lives in services.

Domain types live at this directory's root. Keep engine code independent of React, Expo, Router, Skia, services, UI, and layout. Separate persistent, session, and visual state as specified in `docs/architecture.md`.
