/** Name-specific presentation curves. The invitation clock is a linear 12s loop;
 * its long idle lead-in also keeps foregrounding from immediately replaying it. */
export const nameFoxBreathAmplitude = 0.038;
export const nameFoxPawBaseline = 1171 / 1254;

function unit(value: number) {
  'worklet';
  return Math.min(1, Math.max(0, value));
}

function smooth(value: number) {
  'worklet';
  const t = unit(value);
  return t * t * (3 - 2 * t);
}

/** Reuse the supplied raised-paw pose, with an idle gap between invitations.
 * This is a held greeting pose, not an articulated waving animation. */
export function nameFoxInvitationOpacity(phase: number) {
  'worklet';
  if (phase <= 0.6 || phase >= 0.84) return 0;
  if (phase < 0.65) return smooth((phase - 0.6) / 0.05);
  if (phase <= 0.78) return 1;
  return 1 - smooth((phase - 0.78) / 0.06);
}

export function nameFoxMotionFrame(breath: number, idlePhase: number, arrival: number,
  enabled: boolean, greetingAvailable = true) {
  'worklet';
  const greeting = enabled && greetingAvailable
    ? Math.max(unit(arrival), nameFoxInvitationOpacity(idlePhase)) : 0;
  // Both aligned art sources share the same transform during the crossfade.
  // Settle the breathing and lean while the paw is held up, keeping one cue.
  const idleWeight = enabled ? 1 - greeting : 0;
  return {
    breath: unit(breath) * idleWeight,
    lean: idleWeight === 0 ? 0 : Math.sin(idlePhase * Math.PI * 2) * (Math.PI / 100) * idleWeight,
    greeting,
  };
}
