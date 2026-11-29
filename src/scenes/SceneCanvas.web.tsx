import { Canvas } from '@shopify/react-native-skia';
import { Component, useEffect, useSyncExternalStore, type PropsWithChildren, type ReactNode } from 'react';

import type { SceneCanvasProps } from './SceneCanvas';
import { useSceneGraphicsActive } from './SceneGraphicsContext';
import { isGraphicsContextError, watchWebGraphicsLoss, webGraphicsSupport } from './webGraphicsSupport';

class GraphicsBoundary extends Component<PropsWithChildren<{ fallback: ReactNode }>, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError(error: unknown) {
    // Programming errors must still reach the application's normal error handling.
    if (!isGraphicsContextError(error)) throw error;
    return { failed: true };
  }

  componentDidCatch() {
    webGraphicsSupport.disable();
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

const serverSnapshot = () => false;

/** GPU scenery is optional; all native controls and their state remain mounted. */
export function SceneCanvas({ fallback = null, ...props }: SceneCanvasProps) {
  const active = useSceneGraphicsActive();
  const supported = useSyncExternalStore(webGraphicsSupport.subscribe,
    webGraphicsSupport.getSnapshot, serverSnapshot);
  useEffect(() => {
    if (!active) return;
    webGraphicsSupport.check();
    watchWebGraphicsLoss();
  }, [active]);
  if (!active || !supported) return <>{fallback}</>;
  return <GraphicsBoundary fallback={fallback}><Canvas {...props} /></GraphicsBoundary>;
}
