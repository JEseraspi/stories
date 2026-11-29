# Adaptive presentation

Name, Home, and Story Map use landscape companion positions and background/effect cover transforms in logical measured-content coordinates. Short landscape windows retain native scrolling and readable controls. Portrait compositions and screen artwork have been removed; see [landscape presentation](../../docs/landscape-implementation.md). Other layout support remains reserved for keyboard constraints, fold regions, and future scenic hit mapping.

Resizing must change presentation without replacing the root session or audio coordinator. Fold data must be measured, not inferred from device model. Breakpoints are content-fit starting points from `techstack.md`. Home adapts to ordinary window changes; native fold-aware rendering is not implemented.
