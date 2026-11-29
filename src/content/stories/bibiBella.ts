import type { StoryDefinition } from '@/game/storyTypes';

export const bibiBellaStory: StoryDefinition = {
  schemaVersion: 1, contentVersion: 2, narrationUpgradeFromVersion: 1,
  storyId: 'bibi-bella', titleKey: 'title',
  endingTextKey: 'ending', firstSceneId: 'daisy-garden',
  scenes: [
    { id: 'daisy-garden', titleKey: 'daisy-garden.title', textKey: 'daisy-garden.intro',
      promptKey: 'daisy-garden.prompt', compositionId: 'bibi-bella.daisy-garden', choiceSlotId: 'hello', choices: [
        { id: 'wave', labelKey: 'wave.label', icon: 'hand', flags: { greeting: 'wave' },
          reactionId: 'bibi-bella.wave', responseTextKey: 'wave.response', nextSceneId: 'dewdrop' },
        { id: 'buzz', labelKey: 'buzz.label', icon: 'bee', flags: { greeting: 'buzz' },
          reactionId: 'bibi-bella.buzz', responseTextKey: 'buzz.response', nextSceneId: 'dewdrop' },
      ] },
    { id: 'dewdrop', titleKey: 'dewdrop.title', textKey: 'dewdrop.intro',
      promptKey: 'dewdrop.prompt', compositionId: 'bibi-bella.dewdrop', choiceSlotId: 'drink', choices: [
        { id: 'share-dewdrop', labelKey: 'share-dewdrop.label', icon: 'drop', flags: { drink: 'share' },
          reactionId: 'bibi-bella.share', responseTextKey: 'share-dewdrop.response', nextSceneId: 'evening-path' },
        { id: 'leaf-cup', labelKey: 'leaf-cup.label', icon: 'leaf', flags: { drink: 'cup' },
          reactionId: 'bibi-bella.leaf-cup', responseTextKey: 'leaf-cup.response', nextSceneId: 'evening-path' },
      ] },
    { id: 'evening-path', titleKey: 'evening-path.title', textKey: 'evening-path.intro',
      promptKey: 'evening-path.prompt', compositionId: 'bibi-bella.evening-path', choiceSlotId: 'guide', choices: [
        { id: 'walk', labelKey: 'walk.label', icon: 'bee', flags: { guide: 'bibi' },
          reactionId: 'bibi-bella.walk', responseTextKey: 'walk.response', nextSceneId: 'goodnight-promise' },
        { id: 'flutter', labelKey: 'flutter.label', icon: 'butterfly', flags: { guide: 'bella' },
          reactionId: 'bibi-bella.flutter', responseTextKey: 'flutter.response', nextSceneId: 'goodnight-promise' },
      ] },
    { id: 'goodnight-promise', titleKey: 'goodnight-promise.title', textKey: 'goodnight-promise.intro',
      promptKey: 'goodnight-promise.prompt', compositionId: 'bibi-bella.goodnight-promise', choiceSlotId: 'goodnight', choices: [
        { id: 'wave-goodnight', labelKey: 'wave-goodnight.label', icon: 'hand', flags: { goodnight: 'wave' },
          reactionId: 'bibi-bella.goodnight-wave', responseTextKey: 'wave-goodnight.response', nextSceneId: null },
        { id: 'blow-kiss', labelKey: 'blow-kiss.label', icon: 'heart', flags: { goodnight: 'kiss' },
          reactionId: 'bibi-bella.kiss', responseTextKey: 'blow-kiss.response', nextSceneId: null },
      ] },
  ],
};
