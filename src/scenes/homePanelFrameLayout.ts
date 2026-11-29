import { periodicOffset } from './homeMotionMath';

export const panelFrameGeometry = {
  inset: 4,
  cornerLength: 108,
  cornerBand: 40,
  cornerStrokeAllowance: 2,
  starHaloMultiplier: 3,
  minSize: 96,
} as const;

/** Rotate at the attached stem; staggered harmonics share the frame's clock. */
export function getPanelLeafRotation(phase: number, offset: number, motionEnabled: boolean) {
  'worklet';
  return motionEnabled
    ? 0.18 * periodicOffset(phase * 2, offset) + 0.035 * periodicOffset(phase * 3, offset + 0.18)
    : 0;
}

/** A raised crest, rounded shoulders, inset waist, and mirrored lower scallops. */
export function getHomePanelContour(width: number, height: number, inset: number, scale: number) {
  const s = scale;
  const left = inset;
  const right = width - inset;
  const bottom = height - inset;
  const mid = width / 2;
  const centerY = height / 2;
  const cap = inset + 12 * s;
  const foot = bottom - 12 * s;
  const shoulder = inset + 76 * s;
  const waistTop = Math.max(shoulder, height * 0.42);
  const waistBottom = height - waistTop;
  const leftCrown = `C${left} ${inset + 46 * s} ${left + 20 * s} ${inset + 50 * s} ${left + 20 * s} ${inset + 38 * s} Q${left + 20 * s} ${cap} ${left + 54 * s} ${cap} H${mid - 62 * s} C${mid - 22 * s} ${cap} ${mid - 20 * s} ${inset} ${mid} ${inset}`;
  const rightCrown = `C${mid + 20 * s} ${inset} ${mid + 22 * s} ${cap} ${mid + 62 * s} ${cap} H${right - 54 * s} Q${right - 20 * s} ${cap} ${right - 20 * s} ${inset + 38 * s} C${right - 20 * s} ${inset + 50 * s} ${right} ${inset + 46 * s} ${right} ${shoulder}`;
  return `M${mid} ${inset} ${rightCrown}
    V${waistTop} C${right} ${centerY - 12 * s} ${right - 7 * s} ${centerY - 12 * s} ${right - 7 * s} ${centerY}
    C${right - 7 * s} ${centerY + 12 * s} ${right} ${centerY + 12 * s} ${right} ${waistBottom}
    V${bottom - 76 * s} C${right} ${bottom - 46 * s} ${right - 20 * s} ${bottom - 50 * s} ${right - 20 * s} ${bottom - 38 * s}
    Q${right - 20 * s} ${foot} ${right - 54 * s} ${foot} H${mid + 62 * s}
    C${mid + 22 * s} ${foot} ${mid + 20 * s} ${bottom} ${mid} ${bottom}
    C${mid - 20 * s} ${bottom} ${mid - 22 * s} ${foot} ${mid - 62 * s} ${foot} H${left + 54 * s}
    Q${left + 20 * s} ${foot} ${left + 20 * s} ${bottom - 38 * s}
    C${left + 20 * s} ${bottom - 50 * s} ${left} ${bottom - 46 * s} ${left} ${bottom - 76 * s}
    V${waistBottom} C${left} ${centerY + 12 * s} ${left + 7 * s} ${centerY + 12 * s} ${left + 7 * s} ${centerY}
    C${left + 7 * s} ${centerY - 12 * s} ${left} ${centerY - 12 * s} ${left} ${waistTop}
    V${shoulder} ${leftCrown} Z`;
}

/** Measured panel coordinates; decoration never determines content layout. */
export function getHomePanelFrameLayout(width: number, height: number) {
  if (!Number.isFinite(width) || !Number.isFinite(height)
    || width < panelFrameGeometry.minSize || height < panelFrameGeometry.minSize) return null;
  const inset = panelFrameGeometry.inset;
  const radius = Math.min(38, (width - inset * 2) / 2, (height - inset * 2) / 2);
  const cornerScale = Math.min(1, width / 420, (height - inset * 2) / 260);
  const cornerY = inset + 12 * cornerScale;
  const moonY = inset + 18 * cornerScale;
  const corners = [
    { x: inset, y: cornerY, scaleX: cornerScale, scaleY: cornerScale },
    { x: width - inset, y: cornerY, scaleX: -cornerScale, scaleY: cornerScale },
    { x: inset, y: height - cornerY, scaleX: cornerScale, scaleY: -cornerScale },
    { x: width - inset, y: height - cornerY, scaleX: -cornerScale, scaleY: -cornerScale },
  ];
  const stars = [
    { x: width / 2 - 28 * cornerScale, y: moonY, radius: 1.8 * cornerScale, phase: 0.1 },
    { x: width / 2 + 28 * cornerScale, y: moonY, radius: 1.8 * cornerScale, phase: 0.6 },
    { x: 12, y: height * 0.42, radius: 1.7 * cornerScale, phase: 0.3 },
    { x: width - 12, y: height * 0.58, radius: 1.7 * cornerScale, phase: 0.8 },
    { x: width / 2 - 24 * cornerScale, y: height - moonY, radius: 1.6 * cornerScale, phase: 0.45 },
    { x: width / 2 + 24 * cornerScale, y: height - moonY, radius: 1.6 * cornerScale, phase: 0.95 },
  ];
  return {
    width, height, radius, cornerScale, corners, stars, moonY, flourishY: height - moonY,
    edgePath: getHomePanelContour(width, height, inset, cornerScale),
    rimPath: getHomePanelContour(width, height, 7, cornerScale),
    innerPath: getHomePanelContour(width, height, 10, cornerScale),
  };
}

export function getPanelFrameSweep(phase: number) {
  'worklet';
  const progress = Math.max(0, Math.min(1, phase));
  return {
    start: Math.max(0, progress * 1.16 - 0.16),
    end: Math.min(1, progress * 1.16),
    opacity: progress === 0 || progress === 1 ? 0 : Math.sin(progress * Math.PI) * 0.8,
  };
}
