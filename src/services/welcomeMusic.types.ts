export type WelcomeMusicStatus = 'loading' | 'playing' | 'paused' | 'muted' | 'error';

export type WelcomeMusicState = Readonly<{
  status: WelcomeMusicStatus;
  resting: boolean;
}>;

export type WelcomeMusicEvent = { type: 'interrupted' | 'error' };

/** Platform operations are private to the root music coordinator. */
export interface WelcomeMusicAdapter {
  initialize(): Promise<void>;
  play(): Promise<void>;
  pause(): void;
  setVolume(volume: number): void;
  subscribe(listener: (event: WelcomeMusicEvent) => void): () => void;
  dispose(): void;
}

export class CancelledMusicOperation extends Error {
  constructor() { super('Music operation cancelled'); }
}
