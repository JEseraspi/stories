/** Selection metadata only. Playable scene graphs and checkpoints are separate. */
export type StoryMapAssetId = `story-map.${string}`;

export type StoryMapEntry = Readonly<{
  storyId: string;
  textKey: string;
  assetId: StoryMapAssetId;
  availability: 'preview' | 'playable';
  contentVersion: number;
  coreSceneCount: number;
  estimatedMinutes: number;
}>;

export type StoryMapText = Readonly<{
  title: string;
  shortTitle: string;
  description: string;
  excerpt: string;
  setting: string;
  characters: readonly string[];
}>;

/** Validate registrations against the actual bundled text and media registries. */
export function validateStoryCatalog(entries: readonly StoryMapEntry[],
  text: Readonly<Record<string, StoryMapText>>, assetIds: readonly string[]): string[] {
  const errors: string[] = [];
  const stories = new Set<string>();
  const assets = new Set(assetIds);
  for (const entry of entries) {
    if (!entry.storyId.trim()) errors.push('Story ID must not be blank.');
    if (stories.has(entry.storyId)) errors.push(`Duplicate story ID: ${entry.storyId}`);
    stories.add(entry.storyId);
    const words = text[entry.textKey];
    if (!words || !words.title.trim() || !words.shortTitle.trim() || !words.description.trim()
      || !words.excerpt.trim() || !words.setting.trim() || !words.characters.length
      || words.characters.some(character => !character.trim())) {
      errors.push(`Missing story text: ${entry.textKey}`);
    }
    if (!assets.has(entry.assetId)) errors.push(`Missing story artwork: ${entry.assetId}`);
    if (!Number.isInteger(entry.contentVersion) || entry.contentVersion < 1) {
      errors.push(`Invalid content version: ${entry.storyId}`);
    }
    if (!Number.isInteger(entry.coreSceneCount) || entry.coreSceneCount < 1) {
      errors.push(`Invalid core scene count: ${entry.storyId}`);
    }
    if (!Number.isFinite(entry.estimatedMinutes) || entry.estimatedMinutes <= 0) {
      errors.push(`Invalid reading estimate: ${entry.storyId}`);
    }
    if (entry.availability !== 'preview' && entry.availability !== 'playable') {
      errors.push(`Invalid availability: ${entry.storyId}`);
    }
  }
  return errors;
}
