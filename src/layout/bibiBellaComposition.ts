export type BibiBellaRect = Readonly<{ x: number; y: number; width: number; height: number }>;

/** Positions are viewport logical units. Feet share one baseline above the leaf. */
export function getBibiBellaComposition(width: number, height: number, sceneId = 'daisy-garden') {
  const w = Number.isFinite(width) ? Math.max(0, width) : 0;
  const h = Number.isFinite(height) ? Math.max(0, height) : 0;
  const size = Math.max(0, Math.min(w * 0.46, h * 0.77, 440));
  const baseline = h * 0.9;
  const top = baseline - size * (478 / 512);
  const rect = (center: number): BibiBellaRect => ({ x: w * center - size / 2, y: top, width: size, height: size });
  // Overscan covers the entire bounded camera drift, even at very wide ratios.
  const chapterZoom = sceneId === 'dewdrop' ? 1.24 : sceneId === 'evening-path' ? 1.16 : 1.05;
  const scale = Math.max(w / 1672, h / 940) * chapterZoom;
  const finalScene = sceneId === 'goodnight-promise';
  const focusX = sceneId === 'daisy-garden' ? 0.34 : sceneId === 'evening-path' ? 0.68 : 0.5;
  // Keep the painted foreground leaf below the friends in short, wide panes.
  // Clamping retains overscan for the camera instead of exposing a bare edge.
  const plateY = Math.max(h - 940 * scale, Math.min(-h * 0.006, baseline - 740 * scale));
  return { width: w, height: h, bibi: rect(finalScene ? 0.29 : 0.33), bella: rect(finalScene ? 0.73 : 0.69), baseline,
    plate: { x: (w - 1672 * scale) * focusX, y: plateY,
      width: 1672 * scale, height: 940 * scale },
    dewdrop: { x: w * 0.515, y: baseline - size * 0.10, radius: Math.max(0, Math.min(size * 0.055, 17)) },
  };
}

/** Atlas frames 0=rest, 1..4=blink, 5..8=hello, 9..12=cozy.
 * This is only visual sampling; no frame resolves a story command. */
export function bibiBellaPoseFrame(clock: number, reaction: number, enabled: boolean,
  sceneId: string, selectedChoiceId: string | undefined, character: 'bibi' | 'bella', complete = false) {
  'worklet';
  const closing = sceneId === 'goodnight-promise';
  const cozy = selectedChoiceId === 'share-dewdrop' || selectedChoiceId === 'leaf-cup';
  const r = enabled && Number.isFinite(reaction) ? Math.max(0, Math.min(1, reaction)) : 1;
  if (!enabled) return (closing && (selectedChoiceId !== undefined || complete)) || cozy ? 12 : selectedChoiceId ? 8 : 0;
  if (closing && (selectedChoiceId !== undefined || complete)) {
    if (selectedChoiceId === 'wave-goodnight' && r < 0.64) {
      const amount = r < 0.2 ? r / 0.2 : r < 0.38 ? 1 : (0.64 - r) / 0.26;
      const step = Math.round(Math.max(0, Math.min(1, amount)) * 4);
      return step ? 4 + step : 0;
    }
    const amount = selectedChoiceId === 'wave-goodnight' ? (r - 0.64) / 0.36
      : selectedChoiceId === 'blow-kiss' ? r / 0.65 : 1;
    const step = Math.round(Math.max(0, Math.min(1, amount)) * 4);
    return step ? 8 + step : 0;
  }
  if (cozy) {
    // The sip/nod is staggered, then both retain the acknowledged outcome pose.
    const delay = selectedChoiceId === 'share-dewdrop' && character === 'bella' ? 0.45 : 0;
    const amount = Math.max(0, Math.min(1, (r - delay) / 0.38));
    const step = Math.round(amount * 4);
    return step ? 8 + step : 0;
  }
  if (selectedChoiceId && r < 1) {
    const lead = selectedChoiceId === 'flutter' ? character === 'bella'
      : selectedChoiceId === 'walk' ? character === 'bibi' : true;
    const delay = selectedChoiceId === 'wave' && character === 'bibi' ? 0.12 : 0;
    const local = Math.max(0, Math.min(1, (r - delay) / (1 - delay)));
    if (lead) {
      const amount = local < 0.22 ? local / 0.22 : local < 0.62 ? 1 : (1 - local) / 0.38;
      const step = Math.round(Math.max(0, Math.min(1, amount)) * 4);
      return step ? 4 + step : 0;
    }
  }
  if (!Number.isFinite(clock)) return 0;
  const t = ((clock + (character === 'bella' ? 0.31 : 0)) % 1 + 1) % 1;
  if (t < 0.65 || t > 0.69) return 0;
  const blink = 1 - Math.abs((t - 0.67) / 0.02);
  return Math.round(Math.max(0, Math.min(1, blink)) * 4);
}
