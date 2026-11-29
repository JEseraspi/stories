/** Presentation-only timing for a four-pose, grounded curiosity clip.
 * The long rest leaves room for reading and the existing blink/breath cycles. */
export function characterPoseAt(phase: number, enabled = true) {
  'worklet';
  if (!enabled || !Number.isFinite(phase) || phase <= 0.5 || phase >= 0.75) {
    return { from: 0, to: 0, mix: 0, resting: true };
  }
  const position = (phase - 0.5) * 24;
  const segment = Math.min(5, Math.floor(position));
  const sequence = [0, 1, 2, 3, 2, 1, 0];
  const progress = position - segment;
  return { from: sequence[segment]!, to: sequence[segment + 1]!,
    mix: progress * progress * (3 - 2 * progress), resting: false };
}

/** Native atlas has 13 alpha-preserving poses in a four-column grid. */
export function nativeCharacterPoseAt(phase: number, enabled = true) {
  'worklet';
  const pose = characterPoseAt(phase, enabled);
  return Math.round((pose.from + (pose.to - pose.from) * pose.mix) * 4);
}
