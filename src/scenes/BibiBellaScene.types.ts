export type BibiBellaSceneProps = {
  sceneId: string;
  selectedChoiceId?: string;
  /** Stable committed-choice occurrence; narration/checkpoint updates retain it. */
  reactionKey?: string;
  phase: string;
  narrating?: boolean;
  active: boolean;
  gentleMotion: boolean;
  width: number;
  height: number;
};
