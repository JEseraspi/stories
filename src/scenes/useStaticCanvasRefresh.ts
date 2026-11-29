import { useCanvasRef } from '@shopify/react-native-skia';
import { useCallback, useEffect, useRef } from 'react';
import { Platform } from 'react-native';

/** A static web canvas needs a final paint after layout and async image commits.
 * Coalesce readiness notifications into one finite repaint, never a motion loop. */
export function useStaticCanvasRefresh(motionEnabled: boolean, revision: string) {
  const canvasRef = useCanvasRef();
  const frame = useRef<number | null>(null);
  const mounted = useRef(true);
  const refresh = useCallback(() => {
    if (Platform.OS !== 'web' || motionEnabled || !mounted.current) return;
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      frame.current = requestAnimationFrame(() => {
        frame.current = null;
        if (mounted.current) canvasRef.current?.redraw();
      });
    });
  }, [canvasRef, motionEnabled]);

  useEffect(() => {
    mounted.current = true;
    refresh();
    return () => {
      mounted.current = false;
      if (frame.current !== null) cancelAnimationFrame(frame.current);
      frame.current = null;
    };
  }, [refresh, revision]);

  return { canvasRef, refresh };
}
