export type StoryChoice = Readonly<{
  id: string;
  labelKey: string;
  icon: string;
  flags: Readonly<Record<string, string>>;
  reactionId: string;
  responseTextKey: string;
  nextSceneId: string | null;
}>;
export type StoryScene = Readonly<{
  id: string;
  titleKey: string;
  textKey: string;
  promptKey: string;
  compositionId: string;
  choiceSlotId: string;
  choices: readonly StoryChoice[];
}>;
export type StoryDefinition = Readonly<{
  schemaVersion: 1;
  contentVersion: number;
  /** Only for new recordings with identical text, IDs, and semantic scene/choice graph. */
  narrationUpgradeFromVersion?: number;
  storyId: string;
  titleKey: string;
  endingTextKey: string;
  firstSceneId: string;
  scenes: readonly StoryScene[];
}>;
export type StoryCheckpoint = Readonly<{
  schemaVersion: 1;
  contentVersion: number;
  storyId: string;
  runId: string;
  sceneId: string;
  revision: number;
  phase: 'awaiting_input' | 'feedback' | 'complete';
  paused: boolean;
  choices: Readonly<Record<string, string>>;
  flags: Readonly<Record<string, string>>;
  completedCoreSceneIds: readonly string[];
  reactionId: string | null;
  responseTextKey: string | null;
  narration: Readonly<{ clipId: string; positionMs: number; finished: boolean }>;
}>;
export type StoryProgress = Readonly<{
  schemaVersion: 1;
  storyId: string;
  historicalCompleted: boolean;
  checkpoint: StoryCheckpoint;
}>;
export type StoryEvent =
  | { type: 'choose'; choiceId: string; expectedRevision: number; expectedRunId?: string }
  | { type: 'next'; expectedRevision: number; expectedRunId?: string }
  | { type: 'pause' }
  | { type: 'resume' };

export type StorySessionState = Readonly<{
  status: 'loading' | 'ready' | 'error';
  checkpoint: StoryCheckpoint | null;
  historicalCompleted: boolean;
  busy: boolean;
  error: string | null;
  narrationStatus: 'unavailable' | 'loading' | 'playing' | 'ready' | 'error';
  narrationMuted: boolean;
  readingMode: 'read_to_me' | 'read_together';
}>;
