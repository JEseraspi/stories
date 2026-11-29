import { type ComponentRef, type RefObject, useLayoutEffect, useState } from 'react';
import type { View } from 'react-native';

import type { SceneRect } from './homeComposition';

/** onLayout can miss position-only changes on web. Measure against the scene
 * after responsive layout settles; old async results cannot restore old bounds. */
export function useSceneMeasurements(parent: RefObject<ComponentRef<typeof View> | null>,
  targets: readonly RefObject<ComponentRef<typeof View> | null>[], revision: string, inset = 0): readonly SceneRect[] | null {
  const [measurement, setMeasurement] = useState<{
    revision: string; rects: readonly SceneRect[];
  } | null>(null);

  useLayoutEffect(() => {
    let cancelled = false;
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        const relativeTo = parent.current;
        if (!relativeTo || targets.length === 0) return;
        const rects: SceneRect[] = [];
        let remaining = targets.length;
        targets.forEach((target, index) => {
          target.current?.measureLayout(relativeTo, (x, y, width, height) => {
            if (cancelled || width <= 0 || height <= 0) return;
            rects[index] = { x: x - inset, y: y - inset, width, height };
            remaining -= 1;
            if (remaining === 0) setMeasurement({ revision, rects });
          }, () => { /* Keep scenery protected if a native view cannot be measured. */ });
        });
      });
    });
    return () => { cancelled = true; cancelAnimationFrame(frame); };
  }, [inset, parent, revision, targets]);

  return measurement?.revision === revision ? measurement.rects : null;
}
