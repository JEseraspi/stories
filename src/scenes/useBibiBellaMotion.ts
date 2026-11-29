import { useEffect, useRef } from 'react';
import { cancelAnimation, Easing, ReduceMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import type { BibiBellaSceneProps } from './BibiBellaScene.types';
import { useAmbientCycle } from './useAmbientCycle';
import { useSceneActivity } from './useSceneActivity';

/** Current-scene visual lifetime only; pause/background cancels every animation. */
export function useBibiBellaMotion(props: BibiBellaSceneProps) {
  const { motionEnabled } = useSceneActivity(props.active, props.gentleMotion);
  const clock = useAmbientCycle(motionEnabled, 8200, 'loop');
  const breath = useAmbientCycle(motionEnabled, 5200, 'loop');
  const drift = useAmbientCycle(motionEnabled, 24000, 'loop');
  const entrance = useSharedValue(1);
  const reaction = useSharedValue(1);
  const enteredScene = useRef(props.sceneId);
  const occurrence = props.selectedChoiceId
    ? JSON.stringify([props.sceneId, props.reactionKey, props.selectedChoiceId]) : undefined;
  // A restored/remounted committed outcome is already delivered. New choices
  // are observed independently of feedback/ready_next and narration phases.
  const delivered = useRef({ sceneId: props.sceneId, occurrence });

  useEffect(() => {
    const changedScene = enteredScene.current !== props.sceneId;
    enteredScene.current = props.sceneId;
    cancelAnimation(entrance);
    entrance.set(1);
    if (motionEnabled && changedScene) {
      entrance.set(0);
      entrance.set(withTiming(1, { duration: 720, easing: Easing.inOut(Easing.sin), reduceMotion: ReduceMotion.Never }));
    }
    return () => cancelAnimation(entrance);
  }, [motionEnabled, props.sceneId, entrance]);

  useEffect(() => {
    const previous = delivered.current;
    const changedChoice = previous.sceneId === props.sceneId && occurrence !== undefined
      && previous.occurrence !== occurrence;
    // Consume an occurrence even when motion is off or the scene is inactive.
    // Foregrounding, narration replay and preference changes cannot replay it.
    delivered.current = { sceneId: props.sceneId, occurrence };
    cancelAnimation(reaction);
    reaction.set(1);
    if (motionEnabled && changedChoice) {
      reaction.set(0);
      reaction.set(withTiming(1, { duration: 2200, easing: Easing.linear, reduceMotion: ReduceMotion.Never }));
    }
    return () => cancelAnimation(reaction);
  }, [motionEnabled, props.sceneId, occurrence, reaction]);
  return { motionEnabled, clock, breath, drift, reaction, entrance };
}
