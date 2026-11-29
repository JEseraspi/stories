export type StoryNarrationClip = Readonly<{
  source: number;
  text: string;
  durationMs: number;
  voiceId: 'kokoro-heart-en-us';
}>;

export type StoryNarrationEvent = Readonly<{
  type: 'ended' | 'error' | 'interrupted';
  clipId: string;
  token: string;
}>;

/** One session-owned speech channel. Tokens identify a playback, never a clip. */
export interface StoryNarrationAdapter {
  play(clipId: string, token: string, positionMs?: number): Promise<void>;
  getPosition(): number;
  /** Silence and release the instance; explicit resume supplies this position. */
  pause(): number;
  stop(): void;
  setVolume(value: number): void;
  subscribe(listener: (event: StoryNarrationEvent) => void): () => void;
  dispose(): void;
}

export class CancelledNarrationOperation extends Error {
  constructor() { super('Narration operation cancelled'); }
}
