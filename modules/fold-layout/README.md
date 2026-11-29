# Fold layout adapter contract

This folder reserves the local Expo native module boundary. `src/types.ts` contains contract types only. There is no executable adapter, registered native module, package entry point, or autolinking configuration yet. An empty native stub would conceal missing fold support, so registration is deferred with implementation.

When native implementation is requested:

1. Scaffold a local Expo module in this directory using the installed SDK's Expo module tooling. Register Android sources with `expo-module.config.json` and Android build configuration.
2. Add Jetpack WindowManager to the Android module and observe folding features with the activity lifecycle.
3. Send an initial snapshot and updates for the active app window. Convert native physical coordinates into React Native logical units.
4. Expose orientation, fold state, separation, occlusion, and bounds through the TypeScript adapter. Release native subscriptions when inactive/destroyed.
5. Implement an unsupported-platform fallback returning `supported: false` and an empty feature list; distinguish unsupported capability from a supported flat window with no folds.
6. Rebuild Android/iOS development clients. Verify real fold changes and unsupported-platform behavior before claiming support.

Story state and layout region selection belong outside the native module. Android Kotlin sources will live in `android/`; this folder currently contains documentation only. No iOS native implementation is planned for fold detection.
