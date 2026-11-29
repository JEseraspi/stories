type Friend = 'bibi' | 'bella';

function unit(value: number) {
  'worklet';
  return Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 1;
}

function ease(value: number) {
  'worklet';
  const t = unit(value);
  return t * t * (3 - 2 * t);
}

function sip(progress: number, character: Friend) {
  'worklet';
  const start = character === 'bibi' ? 0.02 : 0.45;
  const duration = character === 'bibi' ? 0.53 : 0.55;
  return Math.sin(ease((progress - start) / duration) * Math.PI);
}

/** Bounded presentation of the existing painted poses, never a gameplay clock.
 * Whole-body hovering/leaning acknowledges actions; it is not a walk/wing rig. */
export function bibiBellaCharacterMotion(clock: number, breath: number, reaction: number, enabled: boolean,
  sceneId: string, selectedChoiceId: string | undefined, character: Friend, size: number, complete = false) {
  'worklet';
  const s = Number.isFinite(size) ? Math.max(0, size) : 0;
  const closing = sceneId === 'goodnight-promise';
  const settled = closing && (selectedChoiceId !== undefined || complete);
  const r = enabled ? unit(reaction) : 1;
  const t = Number.isFinite(clock) ? clock * Math.PI * 2 : 0;
  const b = Number.isFinite(breath) ? breath * Math.PI * 2 : 0;
  const offset = character === 'bella' ? 1.7 : 0;
  const quiet = closing ? settled ? 0.18 : 0.4 : 1;
  const towardFriend = character === 'bibi' ? 1 : -1;
  const arc = Math.sin(r * Math.PI);
  let x = 0;
  let y = enabled ? -(0.5 + 0.5 * Math.sin(t + offset)) * (character === 'bella' ? 0.024 : 0.012) * quiet : 0;
  let rotation = enabled ? Math.sin(b + offset) * 0.014 * quiet : 0;

  if (selectedChoiceId === 'wave') {
    rotation += enabled ? towardFriend * arc * (character === 'bella' ? 0.033 : 0.014) : 0;
    y -= enabled && character === 'bella' ? arc * 0.018 : 0;
  } else if (selectedChoiceId === 'buzz') {
    y -= enabled ? arc * (character === 'bibi' ? 0.058 : 0.025) : 0;
    rotation += enabled ? Math.sin(r * Math.PI * 2) * (character === 'bibi' ? 0.035 : 0.018) : 0;
  } else if (selectedChoiceId === 'share-dewdrop') {
    const takingSip = enabled ? sip(r, character) : 0;
    x = towardFriend * (ease(r) * 0.025 + takingSip * 0.045);
    y += takingSip * 0.018;
    rotation += towardFriend * takingSip * 0.037;
  } else if (selectedChoiceId === 'leaf-cup') {
    x = towardFriend * (ease(r) * 0.035 + (enabled ? arc * 0.02 : 0));
    y += enabled ? arc * 0.012 : 0;
    rotation += enabled ? towardFriend * arc * 0.034 : 0;
  } else if (selectedChoiceId === 'walk') {
    const travel = ease((r - (character === 'bella' ? 0.15 : 0)) / (character === 'bella' ? 0.85 : 1));
    x = travel * 0.075;
    y -= enabled ? Math.sin(travel * Math.PI) * (character === 'bibi' ? 0.023 : 0.016) : 0;
    rotation += enabled ? Math.sin(travel * Math.PI) * 0.024 : 0;
  } else if (selectedChoiceId === 'flutter') {
    const travel = ease((r - (character === 'bibi' ? 0.18 : 0)) / (character === 'bibi' ? 0.82 : 1));
    x = travel * 0.065;
    y -= character === 'bella' ? travel * 0.018 + (enabled ? Math.sin(travel * Math.PI) * 0.05 : 0)
      : enabled ? Math.sin(travel * Math.PI) * 0.022 : 0;
    rotation += enabled ? Math.sin(travel * Math.PI) * (character === 'bella' ? -0.025 : 0.02) : 0;
  } else if (selectedChoiceId === 'wave-goodnight') {
    const farewell = enabled ? Math.sin(ease(r / 0.64) * Math.PI) : 0;
    rotation += towardFriend * farewell * 0.032;
    y -= farewell * 0.012;
  } else if (selectedChoiceId === 'blow-kiss') {
    const kiss = enabled ? Math.sin(ease(r / 0.8) * Math.PI) : 0;
    x = towardFriend * kiss * 0.025;
    rotation += towardFriend * kiss * 0.027;
  }

  const lift = Math.max(0, -y);
  return {
    x: x * s, y: y * s, rotation,
    scaleX: enabled ? 1 - Math.sin(b + offset) * 0.003 * quiet : 1,
    scaleY: enabled ? 1 + Math.sin(b + offset) * 0.012 * quiet : 1,
    shadowScale: 1 - Math.min(0.3, lift * 3.2),
    shadowOpacity: 0.3 - Math.min(0.13, lift * 1.7),
  };
}
