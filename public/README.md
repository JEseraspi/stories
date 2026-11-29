# Browser runtime

`canvaskit.wasm` is generated from the installed, locked Skia dependency by `npm install` and `npm run web`. Do not fetch it from a CDN or substitute a different CanvasKit version. The generated file is ignored by Git; `npm run setup:web` recreates it before a web export when needed.
