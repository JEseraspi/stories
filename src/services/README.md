# Service adapters

Profile persistence is implemented through `profileRepository.ts` (native SQLite), `profileRepository.web.ts` (browser localStorage), and the serialized `profileCoordinator.ts`. `ProfileProvider` owns these adapters above Router; presentation submits through the provider. Corrupt/future records fail visibly and are preserved.

`welcomeMusicCoordinator.ts` serializes the shared Name/Home music commands with cancellation tokens. `welcomeMusicAdapter.ts` uses native `expo-audio`; `.web.ts` observes the HTML audio play promise. `WelcomeMusicProvider` owns them above Router. UI dispatches play/mute, preparation cancellation, route activity, and Goodnight intent. Background/interruption returns require explicit resume. Native instances are silenced and released on suspension, retaining position for explicit resume, to avoid native automatic-resume behavior. Mute and volume follow the existing SettingsProvider; playback position remains live state. Narration, ducking, and effects remain deferred.

`storySessionCoordinator.ts` now owns serialized first-story commands, guarded narration tokens, delivery checkpoints, interruption pause and recoverable saving. `storyProgressRepository.ts` uses versioned SQLite transactions; its web adapter uses versioned per-story localStorage. `storyNarrationAdapter.ts` and `.web.ts` play the actual bundled clips. The story route suspends welcome music before explicit story playback. Rendering never owns a player or save. The broader areas below remain possible organization for later shared work:

- `audio/`: one coordinator for narration, music, effects, preview exclusivity, interruptions, and mute.
- `persistence/`: SQLite repositories, migrations, serialized transactions, and versioned checkpoints.
- `assets/`: explicit imports/literal requires keyed by approved asset IDs.
- `lifecycle/`: app activity, audio focus, pause/save coordination, and active-time accounting.

The profile and story databases open lazily. Do not expose direct persistence/audio adapters to presentation components. Runtime failures must be surfaced through the coordinator rather than silently altering domain state. See `docs/bibi-bella-story.md` for current scope and device/audio review gaps.
