import type { SharedValue } from 'react-native-reanimated';

import type { FireflyLayout } from './fireflyMath';
import { SceneFireflies } from './SceneFireflies';

/** Home shares Name's scattered depth, soft pulses and static motion-off mode. */
export function HomeFireflies({ layout, foreground = false, clock, motionEnabled }: {
  layout: FireflyLayout; foreground?: boolean;
  clock: SharedValue<number>; motionEnabled: boolean;
}) {
  return <SceneFireflies layout={layout} foreground={foreground}
    clock={clock} motionEnabled={motionEnabled} />;
}
