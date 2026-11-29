/** Contract only. No native or fallback adapter is implemented yet. */
export interface FoldBounds {
  /** Coordinates relative to the current app window, in logical units. */
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface FoldingFeature {
  readonly bounds: FoldBounds;
  readonly orientation: 'horizontal' | 'vertical';
  readonly state: 'flat' | 'half-opened' | 'unknown';
  readonly isSeparating: boolean;
  readonly occlusionType: 'none' | 'full';
}

export interface FoldSnapshot {
  readonly supported: boolean;
  readonly features: readonly FoldingFeature[];
}

export interface FoldLayoutAdapter {
  getSnapshot(): Promise<FoldSnapshot>;
  /** Subscribe to changes; return a function that releases the subscription. */
  subscribe(listener: (snapshot: FoldSnapshot) => void): () => void;
}
