import { WithSkiaWeb } from '@shopify/react-native-skia/lib/module/web';

import { nameCopy } from '@/content/locales/en/name';
import { SceneGraphicsProvider } from '@/scenes/SceneGraphicsContext';
import { PageLoadingScreen } from '@/ui/loading/PageLoadingScreen';

import type { NameScreenProps } from './NameScreen';

const canvasKitOptions = { locateFile: (file: string) => `/${file}` };
const loadName = async () => ({ default: (await import('./NameScreen')).NameScreen });

export default function NameEntry(props: NameScreenProps) {
  return (
    <SceneGraphicsProvider active={props.active ?? true}>
      <WithSkiaWeb opts={canvasKitOptions} getComponent={loadName} componentProps={props}
      fallback={<PageLoadingScreen message={nameCopy.loading}
        active={props.active ?? true} gentleMotion={props.gentleMotion ?? true} />} />
    </SceneGraphicsProvider>
  );
}

