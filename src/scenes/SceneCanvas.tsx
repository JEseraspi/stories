import { Canvas, type CanvasProps } from '@shopify/react-native-skia';
import type { ReactNode } from 'react';

export type SceneCanvasProps = CanvasProps & { fallback?: ReactNode };

/** Native keeps the installed Skia renderer and its ordinary canvas ref. */
export function SceneCanvas({ fallback, ...props }: SceneCanvasProps) {
  void fallback;
  return <Canvas {...props} />;
}
