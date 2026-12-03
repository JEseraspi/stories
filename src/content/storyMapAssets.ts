import type { ImageRequireSource, ImageSourcePropType } from 'react-native';

import type { StoryMapAssetId } from '@/game/storyCatalog';

/** Keep these literal requires so Metro bundles every destination offline. */
export const storyMapAssets: Readonly<Record<StoryMapAssetId, ImageSourcePropType>> = {
  'story-map.bibi-bella': require('@/assets/art/ink/covers/bibi-bella.jpg'),
  'story-map.cami-camel': require('@/assets/art/ink/covers/cami-camel.jpg'),
  'story-map.coco-fern': require('@/assets/art/ink/covers/coco-fern.jpg'),
  'story-map.daisy-dolphin': require('@/assets/art/ink/covers/daisy-dolphin.jpg'),
  'story-map.ellie-eagle': require('@/assets/art/ink/covers/ellie-eagle.jpg'),
  'story-map.leo-garage': require('@/assets/art/ink/covers/leo-garage.jpg'),
  'story-map.mimi-kitten': require('@/assets/art/ink/covers/mimi-kitten.jpg'),
  'story-map.nellie-elephant': require('@/assets/art/ink/covers/nellie-elephant.jpg'),
  'story-map.poppy-pig': require('@/assets/art/ink/covers/poppy-pig.jpg'),
  'story-map.sunny-puppy': require('@/assets/art/ink/covers/sunny-puppy.jpg'),
  'story-map.moons-goodnight': require('@/assets/art/ink/covers/moons-goodnight.jpg'),
};

export const storyMapWideBackground: ImageRequireSource = require('@/assets/art/ink/library.jpg');
export const storyMapFox: ImageRequireSource = require('@/assets/name/fox-idle-v2.png');
export const storyMapFoxIdleFrames: readonly ImageRequireSource[] = [
  require('@/assets/story-map/library-fox-idle/00.png'),
  require('@/assets/story-map/library-fox-idle/01.png'),
  require('@/assets/story-map/library-fox-idle/02.png'),
  require('@/assets/story-map/library-fox-idle/03.png'),
  require('@/assets/story-map/library-fox-idle/04.png'),
  require('@/assets/story-map/library-fox-idle/05.png'),
];
export const storyMapFoxBlink: ImageRequireSource = require('@/assets/story-map/fox-blink-v2.png');
export const storyMapFoxCurious: ImageRequireSource = require('@/assets/characters/caped-fox-curious-native.png');
export const storyMapBookLeatherTexture: ImageRequireSource = require('@/assets/story-map/book-leather-grain.png');
export const storyMapBookPaperTexture: ImageRequireSource = require('@/assets/story-map/book-paper-grain.png');
