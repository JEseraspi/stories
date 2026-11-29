import { expect, test } from '@jest/globals';

import { storyMapStories } from '@/content/locales/en/storyMap';
import { storyCatalog } from '@/content/storyCatalog';
import { storyMapAssets } from '@/content/storyMapAssets';
import { validateStoryCatalog } from '@/game/storyCatalog';

test('all eleven supplied stories have unique stable registrations and actual English previews', () => {
  expect(storyCatalog).toHaveLength(11);
  expect(validateStoryCatalog(storyCatalog, storyMapStories, Object.keys(storyMapAssets))).toEqual([]);
  expect(storyCatalog.filter(entry => entry.availability === 'playable').map(entry => entry.storyId)).toEqual(['bibi-bella']);
});

test('catalog rejects duplicate identities, unresolved media/text, and invalid versions/scene counts', () => {
  const first = storyCatalog[0]!;
  expect(validateStoryCatalog([first, { ...first, textKey: 'missing', assetId: 'story-map.missing',
    contentVersion: 0, coreSceneCount: 1.5 }], storyMapStories, [first.assetId])).toEqual([
    'Duplicate story ID: bibi-bella', 'Missing story text: missing',
    'Missing story artwork: story-map.missing', 'Invalid content version: bibi-bella',
    'Invalid core scene count: bibi-bella',
  ]);
});

test('catalog accepts more than fifteen stories without changing routes or validation', () => {
  const entries = Array.from({ length: 24 }, (_, index) => ({ ...storyCatalog[index % storyCatalog.length]!, storyId: `story-${index}` }));
  expect(validateStoryCatalog(entries, storyMapStories, storyCatalog.map(entry => entry.assetId))).toEqual([]);
});
