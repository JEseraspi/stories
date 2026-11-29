# Settings viewport layout

31 October 2026: Settings now occupies exactly the current landscape viewport. The page no longer has an outer ScrollView, content-driven scenery height, minimum scene height above the viewport, or a decorative footer reserve. Back and music share a safe-area-aware navigation row.

The settings panel has a bounded height below the measured navigation row. It uses two columns when the remaining height cannot accommodate the vertical parchment layout. Its frame sits in an unpadded host; padding belongs to a separate content wrapper. The web SVG and native canvas have explicit absolute dimensions and cannot shrink with the controls.

Ordinary landscape layouts fit all settings without scrolling. On unusually constrained native safe areas, enlarged text, or save errors, overflow remains inside the panel so controls stay reachable while the page and scenery remain fixed to the viewport. Secondary dialogs retain their own scrolling for long forms and keyboard use. Preferences, dialog state, audio ownership, and motion gating stay in their existing owners.

Browser review passed at 568×320, 844×390, 1024×768, 1280×720, and 1376×1024. At every size, the document and page heights equal the viewport, the panel has no vertical overflow at ordinary text size, and every control stays within the panel. The parchment SVG matches the card's measured dimensions. The Language dialog opens correctly, survives landscape reflow, closes, and restores the music control. No browser console errors were observed. Captures and measured bounds are in `.artifacts/settings-viewport-review/`.

`npm run check` passed TypeScript, lint, and the cached/offline Expo dependency check. Its full test run passed 561 of 563 tests across 71 passing suites, including the Settings screen and web artwork suites. Two tests in the separate Story Map suite exceeded their five-second limits; that suite does not mount the changed Settings components. The full check therefore remains failed, and no all-tests-pass result is claimed. Expo also warns that offline dependency validation is less reliable.

Native-device rendering, enlarged OS text, keyboard behavior, screen readers, and physical-device safe areas remain unverified.
