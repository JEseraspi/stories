import { WithSkiaWeb } from '@shopify/react-native-skia/lib/module/web';

import { PageLoadingScreen } from '@/ui/loading/PageLoadingScreen';
import { SceneGraphicsProvider } from '@/scenes/SceneGraphicsContext';

import type { SettingsScreenProps } from './SettingsScreen';

const canvasKitOptions = { locateFile: (file: string) => `/${file}` };
const loadSettings = async () => ({ default: (await import('./SettingsScreen')).SettingsScreen });

/** Initialize bundled CanvasKit before importing any Settings illustration. */
export default function SettingsEntry(props: SettingsScreenProps) {
  return (
    <SceneGraphicsProvider active={props.active ?? true}>
      <WithSkiaWeb opts={canvasKitOptions} getComponent={loadSettings} componentProps={props}
      fallback={<PageLoadingScreen message="Opening Settings…"
        active={props.active ?? true} gentleMotion={props.settings.gentleMotion} />} />
    </SceneGraphicsProvider>
  );
}

