import type { BibiBellaSceneProps } from './BibiBellaScene.types';
import { BibiBellaSceneFallback } from './BibiBellaSceneFallback';

export type { BibiBellaSceneProps } from './BibiBellaScene.types';

/** Bundled native image scenery avoids a second browser GPU/CanvasKit owner. */
export function BibiBellaScene(props: BibiBellaSceneProps) {
  return <BibiBellaSceneFallback {...props} />;
}
