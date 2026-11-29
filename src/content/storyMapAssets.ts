import type { ImageRequireSource, ImageSourcePropType } from 'react-native';

import type { StoryMapAssetId } from '@/game/storyCatalog';

/** Keep these literal requires so Metro bundles every destination offline. */
export const storyMapAssets: Readonly<Record<StoryMapAssetId, ImageSourcePropType>> = {
  'story-map.bibi-bella': require('@/assets/story-map/bibi-bella.png'),
  'story-map.cami-camel': require('@/assets/story-map/cami-camel.png'),
  'story-map.coco-fern': require('@/assets/story-map/coco-fern.png'),
  'story-map.daisy-dolphin': require('@/assets/story-map/daisy-dolphin.png'),
  'story-map.ellie-eagle': require('@/assets/story-map/ellie-eagle.png'),
  'story-map.leo-garage': require('@/assets/story-map/leo-garage.png'),
  'story-map.mimi-kitten': require('@/assets/story-map/mimi-kitten.png'),
  'story-map.nellie-elephant': require('@/assets/story-map/nellie-elephant.png'),
  'story-map.poppy-pig': require('@/assets/story-map/poppy-pig.png'),
  'story-map.sunny-puppy': require('@/assets/story-map/sunny-puppy.png'),
  'story-map.moons-goodnight': require('@/assets/story-map/moons-goodnight.png'),
};

export const storyMapWideBackground: ImageRequireSource = require('@/assets/story-map/story-library-reference-v3.png');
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
