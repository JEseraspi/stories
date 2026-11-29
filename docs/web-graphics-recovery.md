# Browser graphics recovery

The 28 October 2026 fix addresses `Could not create a WebGL context` from Skia's browser canvas initialization. Static Home button skins and Settings icons previously allocated individual contexts, while retained routes could keep drawing surfaces behind the bookshelf. The Home/Name canvas key also changed when a route became inactive, unnecessarily creating a replacement surface during blur.

## Drawing and lifetime

`SceneCanvas` keeps the installed Skia renderer on native. Its browser implementation uses a shared capability store, a graphics-specific error boundary, and `SceneGraphicsProvider` activity supplied by the Home, Name, and Settings web entries. It probes WebGL once and immediately releases the detached probe. An unavailable browser starts with the supplied static fallback and does not mount a Skia canvas. Inactive routes also use their fallback, preserving screen/control state while releasing their GPU surfaces.

Known context or surface allocation errors disable browser GPU scenery for the tab. Captured `webglcontextlost` events take the same path. Other application errors propagate normally. The fallback remains selected until reload; it neither changes the saved Gentle motion preference nor resets profile, settings, narration owners, or route state. Native renderer configuration and dependencies are unchanged.

Home and Name reuse their bundled backgrounds, character sprites, lamps, and door with the existing composition transforms. The Home frame has an SVG fallback. Settings keeps its existing native bitmap room when animated effects are unavailable. Browser Settings icons/frame and Home button skins use SVG, and inactive optional button glows mount no canvas. Functional labels, input, buttons, sliders, previews, and navigation remain native components. No new artwork, remote renderer, or runtime download service was introduced.

## Verification

Browser evidence is in `.artifacts/webgl-recovery-review/`. Chrome reproduces the exact old failure with WebGL context creation forced to return null. The revised build passes with that same restriction: Name entry saves the nickname, Home remains usable, Settings renders, and three Home → Settings → Home → shelf → Home cycles complete without uncaught exceptions. Those pages allocate zero Skia canvases in the restricted mode. With WebGL available, static artwork avoids the earlier per-icon context allocations and retained routes leave zero canvases beneath the shelf. Forcing actual context loss switches to the static Home composition and navigation still works.

The final offline `npm run check` passes TypeScript, ESLint, installed dependency validation, and 546 tests across 66 suites. Web and Android/iOS Hermes production exports pass. The checks validate the browser fallback and JavaScript/Hermes bundles, not compiled native binaries. Physical Android/iOS visual acceptance, GPU-driver-specific failures, native frame pacing, and device texture memory remain unverified. Outer scene hooks may still decode Skia images and advance their shared clocks while a visible route uses static fallback; capability-aware resource gating remains a performance follow-up, not a navigation prerequisite.
