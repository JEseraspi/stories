# Foundation status

Current policy, 30 October 2026: landscape-only startup and UI supersede the original dual-orientation/iPad multitasking configuration recorded below. Portrait screen assets have been removed. Native cold-launch orientation, device rotation, keyboard, and safe-area behavior remain unverified for this conversion; see [landscape implementation](landscape-implementation.md).

Historical foundation snapshot below. Home was subsequently implemented on 19 October 2026 and Name with local profile persistence on 21 October 2026; see [Home implementation](home-implementation.md) and [Name implementation](name-implementation.md) for current capabilities, assets, tests, and remaining gaps. The original milestone/device claims below are preserved as history.

## Included

- Expo SDK 58/React Native/TypeScript dependency baseline and npm lockfile.
- Expo Router root layout and one infrastructure-only route.
- Root provider composition with safe-area support.
- Installed animation, Skia, audio, SQLite, assets, and development-client dependencies.
- Original foundation configuration supported portrait/landscape and iPad multitasking; this historical setting is superseded by the landscape-only policy above.
- Audio build configuration that disables recording and background playback.
- Strict TypeScript, Expo ESLint, Jest/`jest-expo`, React Native Testing Library, and validation scripts.
- Separate EAS development, preview, and production build profiles.
- Planned source/asset/test directories, architecture rules, and a typed fold adapter contract.

## Deferred until implementation is requested

- Product routes, nickname handling, settings, caregiver gate, and Goodnight.
- Story types and JSON schema, story content, reducer, guards, commands, session reducer/provider, and content validation.
- SQLite schema, migrations, repositories, atomic saves, write serialization, and recovery.
- Audio coordinator, bundled narration, voice previews, runtime interruption policy, and reminder timing.
- Asset registry, approved artwork/audio, Skia renderer, character poses, animation tokens, and reduced-motion behavior.
- Responsive composition, crop and touch transforms, fold region selection, and logical focus preservation.
- Android Jetpack WindowManager module, native registration/autolinking, and runtime unsupported-platform fallback.
- Meaningful game tests and all emulator/physical-device acceptance checks.
- Final app/store identifiers, branded app icons, EAS project connection, signing, and native binaries.

The requested architecture-only phase does not satisfy milestone 1 of `techstack.md`; that milestone requires implemented and device-verified behavior. No milestone is marked complete here.

## Foundation verification on 18 October 2026

| Check | Result |
| --- | --- |
| TypeScript | Passed |
| Expo ESLint | Passed |
| Engine/presentation lint restrictions | Confirmed to reject native/service imports using in-memory probes |
| Expo SDK dependency compatibility | Passed |
| Expo Doctor | 20 of 20 checks passed |
| Expo public configuration evaluation | Passed; native platform/orientation/tablet/audio flags resolve |
| Android and iOS production JavaScript/Hermes export | Passed |
| Jest configuration | Loads; explicitly reports no tests found |
| Native app builds and physical-device behavior | Not run |

The SDK dependency tree also reports npm audit advisories. This is separate from Expo's SDK compatibility checks; see `docs/dependency-audit.md` for the snapshot and constraints.
