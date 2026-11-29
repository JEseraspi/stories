import { WithSkiaWeb } from '@shopify/react-native-skia/lib/module/web';

import { PageLoadingScreen } from '@/ui/loading/PageLoadingScreen';
import { SceneGraphicsProvider } from '@/scenes/SceneGraphicsContext';

import type { HomeScreenProps } from './HomeScreen';

// Load from this app's public directory, never from a third-party CDN.
const canvasKitOptions = { locateFile: (file: string) => `/${file}` };
const loadHome = async () => ({ default: (await import('./HomeScreen')).HomeScreen });

/** Keep all Skia consumers behind WASM initialization, outside Router's routes. */
export default function HomeEntry(props: HomeScreenProps) {
  return (
    <SceneGraphicsProvider active={props.active ?? true}>
      <WithSkiaWeb opts={canvasKitOptions} getComponent={loadHome} componentProps={props}
      fallback={<PageLoadingScreen message="Opening Moonlit Tales…"
        active={props.active ?? true} gentleMotion={props.gentleMotion ?? true} />} />
    </SceneGraphicsProvider>
  );
}

