# Verification plan

Current layout coverage targets landscape phone/tablet viewports, short landscape windows, safe-area insets, and large text. Removed portrait compositions are outside current acceptance. Device cold launch and rotation must confirm the landscape configuration after rebuilding; JavaScript checks do not establish native orientation behavior. See [landscape verification](../docs/landscape-implementation.md).

Jest uses `jest-expo` and React Native Testing Library 14. `ui/` verifies Name validation/input retention, the saved-before-Home flow, nonblocking fade cancellation, Home callbacks, exit/resting behavior, reduced motion/lifecycle policy, reflow cancellation, crop-safe composition, blink/scenery curves, and once-per-entry greetings including StrictMode and interrupted starts. `profile/` covers pure validation, coordinator/provider behavior, browser persistence, and native-repository SQL. `npm test` requires real discovered tests. No placeholder or snapshot-only tests are used.

`nameInput.test.tsx` verifies the native field's ref, controlled draft and forwarded callbacks through focus, typing, blur, reflow and cancellation. `buttonMotion.test.tsx` verifies immediate activation with fixed native bounds, keyboard/pointer versus touch feedback, busy/disabled changes during a gesture, moved-target cancellation and reduced motion during a held press. Visual adapters remain mocked; browser and device checks establish actual rendering separately.

| Folder | Future behavioral coverage |
| --- | --- |
| `game/` | Branch termination, guards, duplicate selections, replay semantics, completion |
| `content/` | Unique IDs, resolvable media/text, four core scenes, reachable endings |
| `services/` | Atomic saves, stale writes/callbacks, migration, recovery, interruptions |
| `ui/` | Accessible activation, navigation/pause behavior, early choices, layout changes |

Engine tests should run without Skia or audio. UI tests use the installed Reanimated/Worklets mocks and packaged resolver; Skia drawing is replaced at the visual boundary. Profile tests inject repositories/storage and exercise real SQL through Node's in-memory SQLite API. These verify behavior and SQL transactions, not GPU interpolation, Expo's native SQLite bridge, or device process recovery. Audio remains unimplemented.

Physical-device/release-like verification remains required for animation and audio quality, fold posture, landscape startup/rotation and resized windows, large text, TalkBack/VoiceOver, offline bundled assets, process recreation, frame pacing, and texture memory. None of those checks are claimed by this foundation. See section 13 of `techstack.md` for the complete acceptance matrix.
