# Native interface

Reserved for reusable reading panels, buttons, choice controls, dialogs, and accessibility behavior. Functional labels remain native live text. Target stable touch bounds and screen-reader/large-text support as defined in `techstack.md`.

`home/` implements the requested Home screen, native menu buttons, exit/availability dialogs, and a quiet resting presentation. Future gameplay components consume session state and dispatch events; they do not write saves or instantiate narration players.

Use shared face tokens from `typography.ts` for functional text and branding. Fonts are loaded from local assets above routes; see [typography](../../docs/typography.md) for the reference match, licenses, and device review requirements.
