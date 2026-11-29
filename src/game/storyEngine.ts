import type { StoryCheckpoint, StoryDefinition, StoryEvent, StoryProgress } from './storyTypes';

export const storySlotKey = (sceneId: string, choiceSlotId: string) => `${sceneId}:${choiceSlotId}`;
export const getStoryScene = (story: StoryDefinition, sceneId: string) => story.scenes.find(scene => scene.id === sceneId);

function validNarrationUpgrade(story: StoryDefinition) {
  const previous = story.narrationUpgradeFromVersion;
  return previous === undefined || (Number.isInteger(previous) && previous > 0 && previous < story.contentVersion);
}

export function createStoryProgress(story: StoryDefinition, runId: string, historicalCompleted = false): StoryProgress {
  const scene = getStoryScene(story, story.firstSceneId);
  if (!scene || !runId.trim()) throw new Error('Invalid story start');
  return { schemaVersion: 1, storyId: story.storyId, historicalCompleted,
    checkpoint: { schemaVersion: 1, contentVersion: story.contentVersion, storyId: story.storyId,
      runId, sceneId: scene.id, revision: 0, phase: 'awaiting_input', paused: false,
      choices: {}, flags: {}, completedCoreSceneIds: [], reactionId: null, responseTextKey: null,
      narration: { clipId: scene.textKey, positionMs: 0, finished: false } } };
}

/** Return a proposal only. The coordinator publishes it after a durable commit. */
export function reduceStory(story: StoryDefinition, progress: StoryProgress, event: StoryEvent): StoryProgress | null {
  const current = progress.checkpoint;
  const scene = getStoryScene(story, current.sceneId);
  if (!scene || current.storyId !== story.storyId || current.contentVersion !== story.contentVersion) return null;
  const revision = current.revision + 1;
  if (event.type === 'pause' || event.type === 'resume') {
    const paused = event.type === 'pause';
    return current.paused === paused ? null : { ...progress, checkpoint: { ...current, paused, revision } };
  }
  if (current.paused || event.expectedRevision !== current.revision) return null;
  if (event.expectedRunId !== undefined && event.expectedRunId !== current.runId) return null;
  const slotKey = storySlotKey(scene.id, scene.choiceSlotId);
  if (event.type === 'choose') {
    if (current.phase !== 'awaiting_input' || current.choices[slotKey]) return null;
    const choice = scene.choices.find(item => item.id === event.choiceId);
    if (!choice) return null;
    return { ...progress, checkpoint: { ...current, revision, phase: 'feedback',
      choices: { ...current.choices, [slotKey]: choice.id }, flags: { ...current.flags, ...choice.flags },
      reactionId: choice.reactionId, responseTextKey: choice.responseTextKey,
      narration: { clipId: choice.responseTextKey, positionMs: 0, finished: false } } };
  }
  if (current.phase !== 'feedback') return null;
  const choice = scene.choices.find(item => item.id === current.choices[slotKey]);
  if (!choice) return null;
  const completed = Array.from(new Set([...current.completedCoreSceneIds, scene.id]));
  if (choice.nextSceneId === null) {
    return { ...progress, historicalCompleted: true, checkpoint: { ...current, revision,
      phase: 'complete', completedCoreSceneIds: completed, reactionId: null, responseTextKey: null,
      narration: { clipId: story.endingTextKey, positionMs: 0, finished: false } } };
  }
  const next = getStoryScene(story, choice.nextSceneId);
  if (!next) return null;
  const finalEntry = next.choices.every(item => item.nextSceneId === null);
  return { ...progress, historicalCompleted: progress.historicalCompleted || finalEntry,
    checkpoint: { ...current, revision, sceneId: next.id, phase: 'awaiting_input',
      completedCoreSceneIds: finalEntry ? Array.from(new Set([...completed, next.id])) : completed,
      reactionId: null, responseTextKey: null,
      narration: { clipId: next.textKey, positionMs: 0, finished: false } } };
}

export function validateStory(story: StoryDefinition, text: Readonly<Record<string, string>>,
  compositionIds: readonly string[], reactionIds: readonly string[]): string[] {
  const errors: string[] = [];
  const scenes = new Set<string>();
  const compositions = new Set(compositionIds);
  const reactions = new Set(reactionIds);
  const checkText = (key: string) => { if (!text[key]?.trim()) errors.push(`Missing text: ${key}`); };
  if (story.schemaVersion !== 1 || !Number.isInteger(story.contentVersion) || story.contentVersion < 1) errors.push('Unsupported story version');
  if (!validNarrationUpgrade(story)) errors.push('Invalid narration recording upgrade');
  if (!story.storyId.trim() || !story.scenes.length) errors.push('Invalid story identity');
  checkText(story.titleKey); checkText(story.endingTextKey);
  for (const scene of story.scenes) {
    if (!scene.id.trim() || scenes.has(scene.id)) errors.push(`Duplicate or blank scene: ${scene.id}`);
    scenes.add(scene.id);
    checkText(scene.titleKey); checkText(scene.textKey); checkText(scene.promptKey);
    if (!compositions.has(scene.compositionId)) errors.push(`Missing composition: ${scene.compositionId}`);
    if (!scene.choiceSlotId.trim() || !scene.choices.length) errors.push(`Missing interaction: ${scene.id}`);
    const choices = new Set<string>();
    for (const choice of scene.choices) {
      if (!choice.id.trim() || choices.has(choice.id)) errors.push(`Duplicate or blank choice: ${scene.id}/${choice.id}`);
      choices.add(choice.id); checkText(choice.labelKey); checkText(choice.responseTextKey);
      if (!reactions.has(choice.reactionId)) errors.push(`Missing reaction: ${choice.reactionId}`);
      if (Object.values(choice.flags).some(value => typeof value !== 'string')) errors.push(`Unsupported flags: ${choice.id}`);
    }
  }
  if (!scenes.has(story.firstSceneId)) errors.push('Missing first scene');
  for (const scene of story.scenes) for (const choice of scene.choices) {
    if (choice.nextSceneId !== null && !scenes.has(choice.nextSceneId)) errors.push(`Broken scene link: ${choice.nextSceneId}`);
  }
  const canFinish = (sceneId: string, visited: Set<string>): boolean => {
    if (visited.has(sceneId)) return false;
    const scene = getStoryScene(story, sceneId);
    return Boolean(scene && scene.choices.every(choice => choice.nextSceneId === null ||
      canFinish(choice.nextSceneId, new Set([...visited, sceneId]))));
  };
  for (const scene of story.scenes) if (!canFinish(scene.id, new Set())) errors.push(`Branch cannot finish: ${scene.id}`);
  const reachable = new Set<string>();
  const visit = (id: string) => { if (reachable.has(id)) return; reachable.add(id);
    getStoryScene(story, id)?.choices.forEach(choice => { if (choice.nextSceneId !== null) visit(choice.nextSceneId); }); };
  visit(story.firstSceneId);
  for (const scene of story.scenes) if (!reachable.has(scene.id)) errors.push(`Unreachable scene: ${scene.id}`);
  return errors;
}

/** Validate data before either restoration or writes; never silently replace it. */
export function decodeStoryProgress(value: unknown, story: StoryDefinition): StoryProgress {
  const invalid = (): never => { throw new Error('Incompatible or damaged story bookmark'); };
  if (!value || typeof value !== 'object') return invalid();
  const saved = value as Partial<StoryProgress>;
  const checkpoint = saved.checkpoint as Partial<StoryCheckpoint> | undefined;
  if (saved.schemaVersion !== 1 || saved.storyId !== story.storyId || typeof saved.historicalCompleted !== 'boolean' || !checkpoint) return invalid();
  if (!validNarrationUpgrade(story)) return invalid();
  const recordingUpgrade = story.narrationUpgradeFromVersion !== undefined &&
    checkpoint.contentVersion === story.narrationUpgradeFromVersion;
  if (checkpoint.schemaVersion !== 1 || (checkpoint.contentVersion !== story.contentVersion && !recordingUpgrade) || checkpoint.storyId !== story.storyId ||
    typeof checkpoint.runId !== 'string' || !checkpoint.runId.trim() || !Number.isInteger(checkpoint.revision) || checkpoint.revision! < 0 ||
    typeof checkpoint.paused !== 'boolean' || !['awaiting_input', 'feedback', 'complete'].includes(checkpoint.phase ?? '') ||
    !getStoryScene(story, checkpoint.sceneId ?? '')) return invalid();
  const isRecord = (item: unknown): item is Record<string, string> => Boolean(item && typeof item === 'object' && !Array.isArray(item) && Object.values(item).every(entry => typeof entry === 'string'));
  if (!isRecord(checkpoint.choices) || !isRecord(checkpoint.flags) || !Array.isArray(checkpoint.completedCoreSceneIds) ||
    checkpoint.completedCoreSceneIds.some(id => typeof id !== 'string' || !getStoryScene(story, id)) ||
    new Set(checkpoint.completedCoreSceneIds).size !== checkpoint.completedCoreSceneIds.length) return invalid();
  for (const [slot, choiceId] of Object.entries(checkpoint.choices)) {
    if (!story.scenes.some(scene => storySlotKey(scene.id, scene.choiceSlotId) === slot && scene.choices.some(choice => choice.id === choiceId))) return invalid();
  }
  const currentScene = getStoryScene(story, checkpoint.sceneId!)!;
  const choice = currentScene.choices.find(item => item.id === checkpoint.choices![storySlotKey(currentScene.id, currentScene.choiceSlotId)]);
  if (checkpoint.phase === 'feedback' && (!choice || checkpoint.reactionId !== choice.reactionId || checkpoint.responseTextKey !== choice.responseTextKey)) return invalid();
  if (checkpoint.phase === 'awaiting_input' && (choice || checkpoint.reactionId !== null || checkpoint.responseTextKey !== null)) return invalid();
  if (checkpoint.phase === 'complete' && (!choice || choice.nextSceneId !== null || !saved.historicalCompleted || checkpoint.reactionId !== null || checkpoint.responseTextKey !== null)) return invalid();
  // Reconstruct the authored path to reject plausible-looking but inconsistent
  // bookmarks (future choices, lost flags, or progress beads on another branch).
  const pathChoices: Record<string, string> = {};
  const expectedFlags: Record<string, string> = {};
  const completedPath: string[] = [];
  let pathScene = getStoryScene(story, story.firstSceneId);
  const visited = new Set<string>();
  while (pathScene && pathScene.id !== currentScene.id) {
    if (visited.has(pathScene.id)) return invalid();
    visited.add(pathScene.id);
    const key = storySlotKey(pathScene.id, pathScene.choiceSlotId);
    const prior = pathScene.choices.find(item => item.id === checkpoint.choices![key]);
    if (!prior || prior.nextSceneId === null) return invalid();
    pathChoices[key] = prior.id; Object.assign(expectedFlags, prior.flags); completedPath.push(pathScene.id);
    pathScene = getStoryScene(story, prior.nextSceneId);
  }
  if (!pathScene) return invalid();
  if (choice) {
    pathChoices[storySlotKey(currentScene.id, currentScene.choiceSlotId)] = choice.id;
    Object.assign(expectedFlags, choice.flags);
  }
  const finalEntry = currentScene.choices.every(item => item.nextSceneId === null);
  if (finalEntry) { completedPath.push(currentScene.id); if (!saved.historicalCompleted) return invalid(); }
  const sameRecord = (left: Readonly<Record<string, string>>, right: Readonly<Record<string, string>>) =>
    Object.keys(left).length === Object.keys(right).length && Object.entries(left).every(([key, item]) => right[key] === item);
  if (!sameRecord(pathChoices, checkpoint.choices) || !sameRecord(expectedFlags, checkpoint.flags) ||
    completedPath.length !== checkpoint.completedCoreSceneIds.length || completedPath.some(id => !checkpoint.completedCoreSceneIds!.includes(id))) return invalid();
  const narration = checkpoint.narration;
  const expectedClip = checkpoint.phase === 'feedback' ? choice?.responseTextKey : checkpoint.phase === 'complete' ? story.endingTextKey : currentScene.textKey;
  if (!narration || narration.clipId !== expectedClip || !Number.isFinite(narration.positionMs) || narration.positionMs < 0 || typeof narration.finished !== 'boolean') return invalid();
  const validated = saved as StoryProgress;
  if (!recordingUpgrade) return validated;
  // Timing in a replacement recording cannot be mapped to the old words. Replay
  // only an unfinished clip; never reapply a choice or clear delivered speech.
  // Repositories leave the original stored record intact until the next save.
  return { ...validated, checkpoint: { ...validated.checkpoint, contentVersion: story.contentVersion,
    narration: { ...narration, positionMs: narration.finished ? narration.positionMs : 0 } } };
}
