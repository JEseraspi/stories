# Development setup

The app targets landscape only. `app.json` requests landscape at native launch, limits iPhone/iPad orientations to landscape, and requests full-screen iOS presentation. Rebuild the native development client after this configuration change; a Metro reload cannot update an existing binary. For browser review, use landscape phone/tablet viewports. A normal browser tab cannot rotate the device; the web orientation preference applies where the browser supports installed-app orientation. See [landscape verification](landscape-implementation.md).

## Local prerequisites

- Node.js 22 LTS, version 22.16 or later, or Node.js 24 LTS; npm; Git.
- Android Studio, an Android SDK, a compatible JDK, and an emulator or connected Android device for local Android builds.
- macOS and Xcode for local iOS builds. EAS can build iOS from Windows; installing on physical iPhones/iPads still needs Apple signing and provisioning.

Install dependencies and validate configuration:

```sh
npm ci
npm run check
npm run doctor
```

`npm run check` runs TypeScript, ESLint, Expo dependency compatibility, and Jest, including profile, Name, and Home behavior tests. Watch mode is available with `npm run test:watch`. See [Name implementation](name-implementation.md) and [Home implementation](home-implementation.md) for native verification still required.

`npm run bundle:check` exports Android and iOS Hermes bundles into the ignored `.artifacts/bundle/` directory. This checks JavaScript bundling; it does not compile or install native app binaries.

## Development clients

For browser testing without Android Studio or Xcode, run `npm run web` and open Expo's localhost URL in Chrome or Edge. If 8081 is occupied, accept Expo's offer to use another available port and use the URL it prints. Keep the terminal running and press Ctrl+C to stop it. Chrome DevTools device emulation can exercise narrow windows and rotation; the Rendering panel can emulate reduced motion.

`npm install` and the `preweb` script copy the locked `canvaskit.wasm` into `public/`. `NameEntry.web.tsx` and `HomeEntry.web.tsx` initialize CanvasKit from the local server before dynamically importing Skia consumers; native entries import their screens directly. Web loaders stay outside `src/app/` so Router does not eagerly evaluate Skia consumers. No CDN is required. For a fresh web export run `npm run setup:web` then `npm run bundle:web`; output goes into `.artifacts/web/`.

The browser preview opens Name once, saves a profile in origin-local localStorage, and restores personalized Home on reload. Native profiles use a dedicated SQLite file. To inspect first launch again in a browser, remove only the `moonlit-tales.child-profile` localStorage entry through DevTools, then reload. This is a development inspection action, not a shipped caregiver reset flow. Preview also renders Home availability dialogs and Goodnight; stories, Settings, pronunciation audio, and native fold detection remain deferred. It does not validate mobile GPU/audio/accessibility behavior.

Local Android, with the Android toolchain ready:

```sh
npm run android
```

This generates the native Android project, builds it, installs a development client, and starts Metro. For an already installed client, use `npm start`. On macOS, `npm run ios` performs the equivalent iOS workflow.

For account-backed EAS builds, first choose final application identifiers in `app.json`. `com.moonlittales.app` is a provisional local identifier and does not assert ownership. Configure an Expo account/project and signing when ready:

```sh
npx eas-cli@latest login
npx eas-cli@latest build:configure
npx eas-cli@latest build --profile development --platform android
npx eas-cli@latest build --profile development --platform ios
```

After installing the resulting client:

```sh
npm start
```

These account and build commands have not been run as part of the foundation. `eas.json` already separates development clients, internal preview binaries, and production builds. Do not add account IDs or signing secrets to source control. Replace default Expo branding with approved icons and splash assets before distribution.

Stock Expo Go is not the acceptance environment. The future local fold module will require development builds, and real native behavior must be verified in installed builds. No generated native projects are committed; rebuild after native configuration or module changes.

## Dependency changes

Use `npx expo install <package>` for SDK-managed native packages and `npx expo install <package> --dev` for SDK-managed test/build tooling. Keep the npm lockfile. Run `npm run check:dependencies` and `npm run doctor` after changes. Keep React, React Native, Jest, and React Native Testing Library aligned with the installed Expo SDK.

`metro.config.js` extends Expo's defaults and excludes `.artifacts/` from module scanning, including saved browser profiles and exported previews. Expo Router uses `expo-router/entry` and `src/app/`; TypeScript path aliases are configured in `tsconfig.json`. Reanimated/Worklets use Expo's preset defaults without custom Babel configuration.

## Verification limits

Type checking, linting, dependency checks, config evaluation, and bundle generation validate the foundation. They do not prove that native rendering, audio, SQLite recovery, folding, large-text layout, or offline story playback work. Those implementations and their device checks are deferred. See `tests/README.md` and `docs/foundation-status.md`.
