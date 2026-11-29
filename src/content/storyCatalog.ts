import type { StoryMapEntry } from '@/game/storyCatalog';

export type { StoryMapEntry, StoryMapAssetId } from '@/game/storyCatalog';

/** Order here determines the atlas order. IDs survive reordering and new pages.
 * Preview availability is explicit until an authored, validated player exists.
 * Four core parts is the proposal's future adaptation target, not saved progress.
 * Reading estimates use manuscript words / 130 wpm, rounded up; not measured audio. */
export const storyCatalog: readonly StoryMapEntry[] = [
  { storyId: 'bibi-bella', textKey: 'bibiBella', assetId: 'story-map.bibi-bella', availability: 'playable', contentVersion: 1, coreSceneCount: 4, estimatedMinutes: 4 },
  { storyId: 'cami-camel', textKey: 'camiCamel', assetId: 'story-map.cami-camel', availability: 'preview', contentVersion: 1, coreSceneCount: 4, estimatedMinutes: 6 },
  { storyId: 'coco-fern', textKey: 'cocoFern', assetId: 'story-map.coco-fern', availability: 'preview', contentVersion: 1, coreSceneCount: 4, estimatedMinutes: 6 },
  { storyId: 'daisy-dolphin', textKey: 'daisyDolphin', assetId: 'story-map.daisy-dolphin', availability: 'preview', contentVersion: 1, coreSceneCount: 4, estimatedMinutes: 5 },
  { storyId: 'ellie-eagle', textKey: 'ellieEagle', assetId: 'story-map.ellie-eagle', availability: 'preview', contentVersion: 1, coreSceneCount: 4, estimatedMinutes: 6 },
  { storyId: 'leo-garage', textKey: 'leoGarage', assetId: 'story-map.leo-garage', availability: 'preview', contentVersion: 1, coreSceneCount: 4, estimatedMinutes: 6 },
  { storyId: 'mimi-kitten', textKey: 'mimiKitten', assetId: 'story-map.mimi-kitten', availability: 'preview', contentVersion: 1, coreSceneCount: 4, estimatedMinutes: 6 },
  { storyId: 'nellie-elephant', textKey: 'nellieElephant', assetId: 'story-map.nellie-elephant', availability: 'preview', contentVersion: 1, coreSceneCount: 4, estimatedMinutes: 6 },
  { storyId: 'poppy-pig', textKey: 'poppyPig', assetId: 'story-map.poppy-pig', availability: 'preview', contentVersion: 1, coreSceneCount: 4, estimatedMinutes: 5 },
  { storyId: 'sunny-puppy', textKey: 'sunnyPuppy', assetId: 'story-map.sunny-puppy', availability: 'preview', contentVersion: 1, coreSceneCount: 4, estimatedMinutes: 6 },
  { storyId: 'moons-goodnight', textKey: 'moonsGoodnight', assetId: 'story-map.moons-goodnight', availability: 'preview', contentVersion: 1, coreSceneCount: 4, estimatedMinutes: 5 },
];
