/** Authored plate coordinates, in background pixels. One cover transform maps all layers. */
export const homeEnvironment = {
  lights: [
    { x: 350, y: 463, radius: 18 }, { x: 380, y: 459, radius: 20 },
    { x: 435, y: 462, radius: 20 }, { x: 490, y: 463, radius: 22 },
    { x: 540, y: 471, radius: 20 }, { x: 590, y: 478, radius: 22 },
    { x: 267, y: 530, radius: 24 }, { x: 311, y: 542, radius: 24 },
    { x: 614, y: 532, radius: 22 }, { x: 711, y: 562, radius: 24 },
    { x: 807, y: 503, radius: 24 }, { x: 889, y: 649, radius: 26 },
    { x: 343, y: 669, radius: 26 }, { x: 176, y: 638, radius: 26 },
    { x: 942, y: 652, radius: 22 }, { x: 558, y: 670, radius: 24 },
  ],
  lanterns: [
    { x: 91, y: -52, width: 128, height: 242, phase: 0 },
    { x: 11, y: 49, width: 128, height: 242, phase: 0.55 },
    { x: 1318, y: -13, width: 128, height: 242, phase: 0.25 },
    { x: 1398, y: 109, width: 128, height: 242, phase: 0.8 },
  ],
  sky: 'M250 35 L1190 35 L1330 150 L1300 250 L1230 295 L1080 286 L930 340 L865 308 L800 350 L775 290 L750 245 L718 200 L690 260 L650 275 L605 340 L540 345 L400 330 L270 270 Z',
  clouds: [
    { x: 245, y: 70, width: 380, height: 120, phase: 0.1, drift: -32, opacity: 0.32 },
    { x: 180, y: 180, width: 390, height: 150, phase: 0.45, drift: 44, opacity: 0.42 },
    { x: 850, y: 160, width: 450, height: 140, phase: 0.8, drift: -38, opacity: 0.32 },
  ],
} as const;

/** Keep hanging lamps inside the measured landscape crop. */
export function getVisibleLanterns(left: number, right: number) {
  return homeEnvironment.lanterns.map(item => ({ ...item, x: Math.max(left + 12, Math.min(item.x, right - item.width - 12)) }));
}
