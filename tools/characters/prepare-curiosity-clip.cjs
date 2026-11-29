/* Deterministic extraction/registration only: all new painted poses come from image_gen. */
const fs = require('node:fs');
const path = require('node:path');
const { PNG } = require('pngjs');

const [sourcePath, idlePath, outputPath] = process.argv.slice(2);
if (!outputPath) throw new Error('Usage: node prepare-curiosity-clip.cjs <generated-strip> <original-idle> <atlas-output>');
const source = PNG.sync.read(fs.readFileSync(sourcePath));
const idle = PNG.sync.read(fs.readFileSync(idlePath));
const size = 512;

/** Keep original generated pixels only near four substantial, separated poses.
 * Low-alpha white stippling can link background debris to fur at threshold 8;
 * identify each solid silhouette at 96, then retain its one-pixel alpha edge.
 * This changes alpha support only and never redraws or recolors the character. */
function cleanSourceAlpha(image) {
  const threshold = 96, edgeBand = 1, expectedPoses = 4;
  const pixels = image.width * image.height;
  const labels = new Int32Array(pixels), queue = new Int32Array(pixels);
  const components = [];
  let label = 0;
  for (let point = 0; point < pixels; point++) {
    if (labels[point] || image.data[point * 4 + 3] < threshold) continue;
    const id = ++label;
    let head = 0, tail = 1, x0 = image.width, y0 = image.height, x1 = 0, y1 = 0;
    queue[0] = point; labels[point] = id;
    while (head < tail) {
      const current = queue[head++], x = current % image.width, y = Math.floor(current / image.width);
      x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1);
      y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1);
      const neighbors = [x > 0 ? current - 1 : -1, x < image.width - 1 ? current + 1 : -1,
        y > 0 ? current - image.width : -1, y < image.height - 1 ? current + image.width : -1];
      for (const next of neighbors) {
        if (next < 0 || labels[next] || image.data[next * 4 + 3] < threshold) continue;
        labels[next] = id; queue[tail++] = next;
      }
    }
    components.push({ id, pixels: tail, bounds: { x0, y0, x1, y1 } });
  }
  components.sort((a, b) => b.pixels - a.pixels);
  const poses = components.slice(0, expectedPoses).sort((a, b) => a.bounds.x0 - b.bounds.x0);
  const suitable = poses.length === expectedPoses && poses.every((pose, index) => {
    const b = pose.bounds;
    return pose.pixels >= pixels * 0.01 && b.x1 - b.x0 >= image.width * 0.08
      && b.y1 - b.y0 >= image.height * 0.35
      && (index === 0 || poses[index - 1].bounds.x1 < b.x0);
  }) && (!components[expectedPoses]
    || components[expectedPoses].pixels < Math.min(...poses.map(pose => pose.pixels)) * 0.02);
  if (!suitable) throw new Error('Source alpha cleanup requires four substantial, separated main pose components');
  const selected = new Set(poses.map(pose => pose.id));
  const keep = new Uint8Array(pixels);
  for (let point = 0; point < pixels; point++) {
    if (!selected.has(labels[point])) continue;
    const x = point % image.width, y = Math.floor(point / image.width);
    for (let dy = -edgeBand; dy <= edgeBand; dy++) for (let dx = -edgeBand; dx <= edgeBand; dx++) {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && nx < image.width && ny >= 0 && ny < image.height) keep[ny * image.width + nx] = 1;
    }
  }
  let removedPixels = 0, removedOpaquePixels = 0, removedNearWhitePixels = 0, retainedPixels = 0;
  for (let point = 0; point < pixels; point++) {
    const offset = point * 4, alpha = image.data[offset + 3];
    if (keep[point]) { if (alpha > 0) retainedPixels++; continue; }
    if (alpha > 0) {
      removedPixels++;
      if (alpha >= 128) removedOpaquePixels++;
      if (image.data[offset] > 220 && image.data[offset + 1] > 220 && image.data[offset + 2] > 220) {
        removedNearWhitePixels++;
      }
    }
    image.data.fill(0, offset, offset + 4);
  }
  return { method: 'four-largest-main-components-with-retained-edge-band', alphaThreshold: threshold,
    componentConnectivity: 4, retainedEdgeBandPixels: edgeBand, dilationNeighborhood: '8-neighbor square',
    sourcePixelsPreservedWithinMask: true, rawSourceUnchanged: true,
    suitableMainComponents: true, mainComponents: poses, discardedComponentCount: components.length - expectedPoses,
    removedPixels, removedOpaquePixels, removedNearWhitePixels, retainedPixels };
}
const sourceAlphaCleanup = cleanSourceAlpha(source);

function bounds(image, left = 0, right = image.width) {
  let x0 = right, x1 = left, y0 = image.height, y1 = 0, count = 0;
  for (let y = 0; y < image.height; y++) for (let x = left; x < right; x++) {
    if (image.data[(y * image.width + x) * 4 + 3] < 32) continue;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1);
    y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); count++;
  }
  if (!count) throw new Error('Empty pose');
  return { x0, x1, y0, y1, width: x1 - x0, height: y1 - y0, count };
}
const runs = [];
let run = null;
for (let x = 0; x <= source.width; x++) {
  let count = 0;
  if (x < source.width) for (let y = 0; y < source.height; y++) {
    if (source.data[(y * source.width + x) * 4 + 3] > 32) count++;
  }
  const occupied = count >= Math.max(3, source.height * 0.007);
  if (occupied && run === null) run = x;
  if (!occupied && run !== null) {
    if (x - run > source.width * 0.035) runs.push({ x0: run, x1: x });
    run = null;
  }
}
while (runs.length > 4) {
  let best = 0;
  for (let i = 1; i < runs.length - 1; i++) {
    if (runs[i + 1].x0 - runs[i].x1 < runs[best + 1].x0 - runs[best].x1) best = i;
  }
  runs.splice(best, 2, { x0: runs[best].x0, x1: runs[best + 1].x1 });
}
if (runs.length !== 4) throw new Error(`Expected four separated complete poses; found ${runs.length}`);
const poses = runs.map((r, index) => {
  const left = index === 0 ? 0 : Math.floor((runs[index - 1].x1 + r.x0) / 2);
  const right = index === 3 ? source.width : Math.floor((r.x1 + runs[index + 1].x0) / 2);
  return { ...bounds(source, left, right), left, right };
});
function footCenter(image, b) {
  let sum = 0, weight = 0;
  const top = b.y1 - b.height * 0.055;
  for (let y = Math.floor(top); y < b.y1; y++) for (let x = b.x0; x < b.x1; x++) {
    const alpha = image.data[(y * image.width + x) * 4 + 3];
    if (alpha < 96) continue;
    sum += x * alpha; weight += alpha;
  }
  return weight ? sum / weight : (b.x0 + b.x1) / 2;
}
const target = bounds(idle);
const targetScale = size / idle.width;
const footX = footCenter(idle, target) * targetScale;
const footY = target.y1 * size / idle.height;
const maxHeight = Math.max(...poses.map(b => b.height));
const sharedScale = target.height * size / idle.height / maxHeight;
const neutralCenter = footX + ((poses[0].x0 + poses[0].x1) / 2 - footCenter(source, poses[0])) * sharedScale;
const horizontalOffset = (target.x0 + target.x1) / 2 * targetScale - neutralCenter;
const atlas = new PNG({ width: size * 4, height: size });
function sample(image, x, y, channel) {
  if (x < 0 || y < 0 || x >= image.width || y >= image.height) return 0;
  return image.data[(Math.floor(y) * image.width + Math.floor(x)) * 4 + channel];
}
function draw(image, cell, scale, tx, ty, left = 0, right = image.width) {
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const sx = (x + 0.5 - tx) / scale, sy = (y + 0.5 - ty) / scale;
    if (sx < left || sx >= right) continue;
    const offset = (y * atlas.width + cell * size + x) * 4;
    const alpha = sample(image, sx, sy, 3);
    atlas.data[offset + 3] = alpha;
    if (alpha) for (let c = 0; c < 3; c++) atlas.data[offset + c] = sample(image, sx, sy, c);
  }
}
draw(idle, 0, size / idle.width, 0, 0);
const transforms = [];
for (let index = 1; index < 4; index++) {
  // Use the first three complete generated poses. The fourth settling pose
  // is redundant with reverse playback and can touch the generator's edge.
  const b = poses[index - 1];
  const tx = footX - footCenter(source, b) * sharedScale + horizontalOffset;
  const ty = footY - b.y1 * sharedScale;
  transforms.push({ cell: index, scale: sharedScale, tx, ty, sourceBounds: b });
  draw(source, index, sharedScale, tx, ty, b.left, b.right);
}
// Preserve only the authored paw/talon footprint. A full-width lower-body
// replacement cuts curled tails and side haunches; these semantic x ranges
// exclude those parts and feather into the generated pose in both axes.
const pawRanges = {
  'caped-fox-curious-source.png': [0.42, 0.91],
  'home-fox-curious-source.png': [0.42, 0.87],
  'home-owl-curious-source.png': [0.25, 0.65],
  'settings-owl-curious-source.png': [0.23, 0.62],
};
const pawRange = pawRanges[path.basename(sourcePath)];
if (!pawRange) throw new Error('Register an inspected semantic paw range for this character source');
const bodyHeight = target.height * size / idle.height;
const pawMask = { left: pawRange[0] * size, right: pawRange[1] * size,
  featherX: size * 0.025, blendStartY: footY - bodyHeight * 0.05,
  fullWeightFromY: footY - bodyHeight * 0.015 };
function smoothstep(value) {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}
function pawWeight(x, y) {
  return smoothstep((y - pawMask.blendStartY) / (pawMask.fullWeightFromY - pawMask.blendStartY))
    * smoothstep((x - pawMask.left) / pawMask.featherX)
    * smoothstep((pawMask.right - x) / pawMask.featherX);
}
for (let cell = 1; cell < 4; cell++) for (let y = Math.floor(pawMask.blendStartY); y < size; y++) {
  for (let x = Math.floor(pawMask.left); x < Math.ceil(pawMask.right); x++) {
    const weight = pawWeight(x, y);
    if (weight === 0) continue;
    const from = (y * atlas.width + x) * 4, to = (y * atlas.width + cell * size + x) * 4;
    const a = atlas.data[from + 3] / 255, b = atlas.data[to + 3] / 255;
    const alpha = a * weight + b * (1 - weight);
    for (let c = 0; c < 3; c++) atlas.data[to + c] = alpha === 0 ? 0
      : Math.round((atlas.data[from + c] * a * weight + atlas.data[to + c] * b * (1 - weight)) / alpha);
    atlas.data[to + 3] = Math.round(alpha * 255);
  }
}
// Remove disconnected generation specks, keeping each complete pose's main
// connected alpha component. No marks or replacement artwork are drawn.
const removedSpecks = [];
for (let cell = 1; cell < 4; cell++) {
  const seen = new Uint8Array(size * size), components = [];
  for (let point = 0; point < size * size; point++) {
    const px = point % size, py = Math.floor(point / size);
    if (seen[point] || atlas.data[(py * atlas.width + cell * size + px) * 4 + 3] < 8) continue;
    const queue = [point]; seen[point] = 1;
    for (let q = 0; q < queue.length; q++) {
      const p = queue[q], x = p % size, y = Math.floor(p / size);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy, n = ny * size + nx;
        if (nx < 0 || nx >= size || ny < 0 || ny >= size || seen[n]) continue;
        if (atlas.data[(ny * atlas.width + cell * size + nx) * 4 + 3] < 8) continue;
        seen[n] = 1; queue.push(n);
      }
    }
    components.push(queue);
  }
  components.sort((a, b) => b.length - a.length);
  let removed = 0;
  for (const component of components.slice(1)) for (const point of component) {
    const offset = (Math.floor(point / size) * atlas.width + cell * size + point % size) * 4;
    atlas.data.fill(0, offset, offset + 4); removed++;
  }
  removedSpecks.push({ cell, removedPixels: removed });
}
const finalBounds = [0, 1, 2, 3].map(index => {
  const b = bounds(atlas, index * size, (index + 1) * size);
  return { ...b, x0: b.x0 - index * size, x1: b.x1 - index * size };
});
if (finalBounds.some(b => b.x0 < 1 || b.x1 > size - 1 || b.y0 < 1 || b.y1 > size - 1)) {
  throw new Error('A registered pose clips its cell; inspect source or adjust the shared registration');
}
// Check every alpha value, including faint edge pixels below the bounds cutoff.
const cellChecks = [0, 1, 2, 3].map(cell => {
  let nonzeroAlphaPixels = 0, edgeAlphaPixels = 0, clearedFaintEdgePixels = 0;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const offset = (y * atlas.width + cell * size + x) * 4;
    const alpha = atlas.data[offset + 3];
    if (alpha === 0) continue;
    const edge = x === 0 || y === 0 || x === size - 1 || y === size - 1;
    // Existing idle art has a few alpha=1 border specks. Clear only this
    // imperceptible edge debris; a visible silhouette at an edge still fails.
    if (edge && alpha <= 8) {
      atlas.data.fill(0, offset, offset + 4); clearedFaintEdgePixels++; continue;
    }
    nonzeroAlphaPixels++;
    if (edge) edgeAlphaPixels++;
  }
  if (!nonzeroAlphaPixels || edgeAlphaPixels) {
    throw new Error(`Final cell ${cell} must be nonempty with completely clear alpha edges`);
  }
  return { cell, nonzeroAlphaPixels, edgeAlphaPixels, clearedFaintEdgePixels, nonempty: true, clearEdges: true };
});
let mismatchedPawPixels = 0, fullyPreservedPawPixels = 0;
for (let cell = 1; cell < 4; cell++) for (let y = Math.ceil(pawMask.fullWeightFromY); y < size; y++) {
  for (let x = Math.ceil(pawMask.left + pawMask.featherX); x <= Math.floor(pawMask.right - pawMask.featherX); x++) {
    const from = (y * atlas.width + x) * 4, to = (y * atlas.width + cell * size + x) * 4;
    fullyPreservedPawPixels++;
    if ([0, 1, 2, 3].some(channel => atlas.data[from + channel] !== atlas.data[to + channel])) mismatchedPawPixels++;
  }
}
if (mismatchedPawPixels) throw new Error('Registered cells must retain the original pixels in the fully weighted paw region');
fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, PNG.sync.write(atlas));
const report = { sourcePath, idlePath, outputPath, sourceSize: [source.width, source.height],
  width: atlas.width, height: atlas.height, cellSize: size, frameOrder: ['original-idle', 'generated-neutral', 'curious-1', 'curious-2'],
  commonScale: sharedScale, feetAnchor: [footX / size, footY / size], transforms, frameBounds: finalBounds,
  decodedRgbaBytes: atlas.width * atlas.height * 4, sourceAlphaCleanup, removedSpecks, cellChecks,
  retainedOriginalPaws: { method: 'feathered-semantic-paw-region', units: 'final 512px cell coordinates',
    ...pawMask, fullyPreservedPawPixels, mismatchedFullyPreservedPixels: mismatchedPawPixels,
    feetBaselineY: footY, tailAndSideHaunchExcluded: true },
  checks: { fourNonemptyCells: finalBounds.length === 4, clearCellEdges: true,
    sourcePosesSeparated: true, sharedScale: true, originalIdleInCellZero: true },
  note: 'Deterministic file checks; motion, alpha and identity require visual review.' };
fs.writeFileSync(outputPath.replace(/\.png$/, '-registration.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report));
