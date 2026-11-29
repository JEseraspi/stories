import type { StoryDefinition } from '@/game/storyTypes';

export const camiCamelStory: StoryDefinition = {
  schemaVersion: 1, contentVersion: 1, storyId: 'cami-camel', titleKey: 'cami.title',
  endingTextKey: 'cami.ending', firstSceneId: 'golden-dunes', scenes: [
    { id: 'golden-dunes', titleKey: 'cami.golden-dunes.title', textKey: 'cami.golden-dunes.intro',
      promptKey: 'cami.golden-dunes.prompt', compositionId: 'cami-camel.golden-dunes', choiceSlotId: 'path', choices: [
        { id: 'soft-sand', labelKey: 'cami.soft-sand.label', icon: 'sand', flags: { path: 'sand' },
          reactionId: 'cami-camel.soft-sand', responseTextKey: 'cami.soft-sand.response', nextSceneId: 'oasis-sip' },
        { id: 'little-stones', labelKey: 'cami.little-stones.label', icon: 'stones', flags: { path: 'stones' },
          reactionId: 'cami-camel.little-stones', responseTextKey: 'cami.little-stones.response', nextSceneId: 'oasis-sip' },
      ] },
    { id: 'oasis-sip', titleKey: 'cami.oasis-sip.title', textKey: 'cami.oasis-sip.intro',
      promptKey: 'cami.oasis-sip.prompt', compositionId: 'cami-camel.oasis-sip', choiceSlotId: 'water', choices: [
        { id: 'share-sip', labelKey: 'cami.share-sip.label', icon: 'drop', flags: { water: 'turns' },
          reactionId: 'cami-camel.share-sip', responseTextKey: 'cami.share-sip.response', nextSceneId: 'evening-star' },
        { id: 'palm-cup', labelKey: 'cami.palm-cup.label', icon: 'leaf', flags: { water: 'cup' },
          reactionId: 'cami-camel.palm-cup', responseTextKey: 'cami.palm-cup.response', nextSceneId: 'evening-star' },
      ] },
    { id: 'evening-star', titleKey: 'cami.evening-star.title', textKey: 'cami.evening-star.intro',
      promptKey: 'cami.evening-star.prompt', compositionId: 'cami-camel.evening-star', choiceSlotId: 'star', choices: [
        { id: 'point-star', labelKey: 'cami.point-star.label', icon: 'star', flags: { star: 'point' },
          reactionId: 'cami-camel.point-star', responseTextKey: 'cami.point-star.response', nextSceneId: 'cozy-camp' },
        { id: 'tell-mama', labelKey: 'cami.tell-mama.label', icon: 'speech', flags: { star: 'tell' },
          reactionId: 'cami-camel.tell-mama', responseTextKey: 'cami.tell-mama.response', nextSceneId: 'cozy-camp' },
      ] },
    { id: 'cozy-camp', titleKey: 'cami.cozy-camp.title', textKey: 'cami.cozy-camp.intro',
      promptKey: 'cami.cozy-camp.prompt', compositionId: 'cami-camel.cozy-camp', choiceSlotId: 'goodnight', choices: [
        { id: 'snuggle', labelKey: 'cami.snuggle.label', icon: 'heart', flags: { goodnight: 'snuggle' },
          reactionId: 'cami-camel.snuggle', responseTextKey: 'cami.snuggle.response', nextSceneId: null },
        { id: 'goodnight-wave', labelKey: 'cami.goodnight-wave.label', icon: 'hand', flags: { goodnight: 'wave' },
          reactionId: 'cami-camel.goodnight-wave', responseTextKey: 'cami.goodnight-wave.response', nextSceneId: null },
      ] },
  ],
};
