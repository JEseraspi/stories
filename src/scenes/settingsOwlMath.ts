import type { SceneRect } from '@/layout/homeComposition';

import { motion } from './motion';

/** All anchors are normalized to the complete transparent sprite canvas. */
export type SettingsOwlFrame = {
  width: number;
  height: number;
  feet: { x: number; y: number };
  eyes: readonly { x: number; y: number; rx: number; ry: number }[];
};

/** Measured sprite canvas/alpha bounds and visually authored eye/feet anchors. */
export const settingsOwlFrame: SettingsOwlFrame = {
  width: 1254, height: 1254,
  feet: { x: 533 / 1254, y: 1087 / 1254 },
  eyes: [
    { x: 380 / 1254, y: 484 / 1254, rx: 85 / 1254, ry: 110 / 1254 },
    { x: 667 / 1254, y: 495 / 1254, rx: 115 / 1254, ry: 112 / 1254 },
  ],
};

export const settingsOwlArtwork = {
  width: 1672, height: 941, bodyWidth: 246, feet: { x: 1315, y: 758 },
  patch: { x: 1190, y: 500, width: 300, height: 284 },
} as const;

/** Source-image pixels. Transparent padding is retained when sizing the body. */
export function getSettingsOwlPlacement() {
  const artwork = settingsOwlArtwork;
  const scale = artwork.bodyWidth / 931;
  const rect = { x: artwork.feet.x - 533 * scale, y: artwork.feet.y - 1087 * scale,
    width: settingsOwlFrame.width * scale, height: settingsOwlFrame.height * scale };
  const visibleBody: SceneRect = { x: rect.x + 195 * scale, y: rect.y + 189 * scale,
    width: 931 * scale, height: 916 * scale };
  return { ...artwork, rect, visibleBody };
}

/** Hidden/cropped or completely covered characters do not run idle clocks. */
export function settingsOwlIsVisible(body: SceneRect, viewport: SceneRect,
  guards: readonly SceneRect[] = []) {
  const exposed = { x: Math.max(body.x, viewport.x), y: Math.max(body.y, viewport.y),
    width: Math.min(body.x + body.width, viewport.x + viewport.width) - Math.max(body.x, viewport.x),
    height: Math.min(body.y + body.height, viewport.y + viewport.height) - Math.max(body.y, viewport.y) };
  if (!(exposed.width > 0 && exposed.height > 0)) return false;
  return !guards.some(guard => guard.x <= exposed.x && guard.y <= exposed.y
    && guard.x + guard.width >= exposed.x + exposed.width
    && guard.y + guard.height >= exposed.y + exposed.height);
}

// Two short blinks share one clock, separated by 7.5 and 8.9 seconds.
export const settingsOwlBlinkPeriod = motion.owlBlink * 2;
const blinkStarts = [5600, 13100] as const;

/** A 200ms eyelid overlay, including a quiet 40ms fully closed hold. */
export function settingsOwlBlinkOpacity(phase: number, enabled = true) {
  'worklet';
  if (!enabled) return 0;
  const elapsed = phase * settingsOwlBlinkPeriod;
  for (let index = 0; index < blinkStarts.length; index++) {
    const time = elapsed - blinkStarts[index]!;
    if (time < 0 || time >= 200) continue;
    if (time < 70) return time / 70;
    if (time < 110) return 1;
    return (200 - time) / 90;
  }
  return 0;
}

/** The breathing clock eases from 0 to 1 and back over one owlBreath cycle. */
export function settingsOwlMotionFrame(breath: number, blink: number,
  enabled: boolean, closedAvailable = true) {
  'worklet';
  const inhale = enabled ? Math.max(0, Math.min(1, breath)) : 0;
  return {
    scaleX: 1 + inhale * 0.004,
    scaleY: 1 + inhale * 0.01,
    eyelids: settingsOwlBlinkOpacity(blink, enabled && closedAvailable),
  };
}

/** Only aligned eye patches may replace pixels from the unchanged idle body. */
export function settingsOwlEyeMask(frame: SettingsOwlFrame) {
  return frame.eyes.map(({ x, y, rx, ry }) =>
    `M${x - rx} ${y} a${rx} ${ry} 0 1 0 ${rx * 2} 0 a${rx} ${ry} 0 1 0 ${-rx * 2} 0 Z`).join(' ');
}
