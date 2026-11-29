import { memo, useEffect, useState } from 'react';
import { View } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';

import { LoadingProgressBar } from '@/scenes/LoadingProgressBar';

type Props = {
  progress: SharedValue<number>;
  motionEnabled: boolean;
  duration?: number | undefined;
  width: number;
};

// Semantic updates stay here instead of rerendering the illustrated screen or
// its UI-thread artwork on every readout tick.
const DecorativeProgressBar = memo(LoadingProgressBar);

/** Timed values describe the page presentation, never resource readiness. */
export function LoadingProgress(props: Props) {
  // A new presentation duration gets a fresh deadline; reflow and motion changes
  // preserve this child and its running semantic clock.
  return <ProgressReadout key={props.duration ?? 'resource'} {...props} />;
}

function ProgressReadout({ progress, motionEnabled, duration, width }: Props) {
  const [elapsed, setElapsed] = useState(duration !== undefined && duration <= 0 ? 100 : 0);
  const timed = duration !== undefined;
  const valueText = timed ? `${elapsed}% of page transition` : 'Loading';
  const busy = !timed || elapsed < 100;
  useEffect(() => {
    if (duration === undefined || duration <= 0) return;

    const started = Date.now();
    const timer = setInterval(() => {
      setElapsed(Math.min(100, Math.floor(100 * (Date.now() - started) / duration)));
    }, 80);
    const finish = setTimeout(() => {
      clearInterval(timer);
      setElapsed(100);
    }, duration);
    return () => { clearInterval(timer); clearTimeout(finish); };
  }, [duration]);

  return (
    <View accessible accessibilityRole="progressbar"
      accessibilityLabel={duration === undefined ? 'Getting your story ready' : 'Page transition'}
      accessibilityValue={timed ? { min: 0, max: 100, now: elapsed, text: valueText } : { text: valueText }}
      accessibilityState={{ busy }}
      aria-valuemin={timed ? 0 : undefined} aria-valuemax={timed ? 100 : undefined}
      aria-valuenow={timed ? elapsed : undefined} aria-valuetext={valueText} aria-busy={busy}
      accessibilityLiveRegion="none" style={{ width }}>
      <View pointerEvents="none" accessible={false} accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants">
        <DecorativeProgressBar progress={progress} motionEnabled={motionEnabled}
          duration={duration} width={width} />
      </View>
    </View>
  );
}
