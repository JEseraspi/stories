/* Deterministic extraction/registration/compositing only. Character pixels are imagegen-authored. */
const fs = require('node:fs');
const path = require('node:path');
const { PNG } = require('pngjs');
const directory = __dirname;
const size = 512;

function sample(source, x, y, channel) {
  if (x < 0 || y < 0 || x >= source.width - 1 || y >= source.height - 1) return 0;
  const x0 = Math.floor(x), y0 = Math.floor(y), tx = x - x0, ty = y - y0;
  const p = (xx, yy) => source.data[(yy * source.width + xx) * 4 + channel];
  return p(x0, y0) * (1 - tx) * (1 - ty) + p(x0 + 1, y0) * tx * (1 - ty)
    + p(x0, y0 + 1) * (1 - tx) * ty + p(x0 + 1, y0 + 1) * tx * ty;
}

function prepare(character) {
  const source = PNG.sync.read(fs.readFileSync(path.join(directory, `${character}-generated-strip.png`)));
  // Find real separated silhouettes by solid-alpha column projection, not assumed slots.
  const occupied = Array.from({ length: source.width }, (_, x) => {
    let count = 0;
    for (let y = 0; y < source.height; y++) if (source.data[(y * source.width + x) * 4 + 3] > 128) count++;
    return count > 3;
  });
  const intervals = [];
  let start = -1;
  for (let x = 0; x <= source.width; x++) {
    if (occupied[x] && start < 0) start = x;
    if (!occupied[x] && start >= 0) { if (x - start > 30) intervals.push({ x0: start, x1: x }); start = -1; }
  }
  if (intervals.length !== 4) throw new Error(`${character}: expected four separated silhouettes, found ${intervals.length}`);
  const bounds = intervals.map(({ x0, x1 }, i) => {
    const left = i === 0 ? 0 : Math.floor((intervals[i - 1].x1 + x0) / 2);
    const right = i === 3 ? source.width : Math.floor((x1 + intervals[i + 1].x0) / 2);
    let minY = source.height, maxY = 0, minX = right, maxX = left;
    for (let y = 0; y < source.height; y++) for (let x = left; x < right; x++) {
      if (source.data[(y * source.width + x) * 4 + 3] < 32) continue;
      minY = Math.min(minY, y); maxY = Math.max(maxY, y);
      minX = Math.min(minX, x); maxX = Math.max(maxX, x);
    }
    // Feet/body registration uses the bottom quarter, rather than wing extent.
    let weightedX = 0, weight = 0;
    for (let y = Math.round(maxY - (maxY - minY) * 0.18); y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const alpha = source.data[(y * source.width + x) * 4 + 3];
        if (alpha > 128) { weightedX += x * alpha; weight += alpha; }
      }
    }
    return { x0: minX, y0: minY, x1: maxX + 1, y1: maxY + 1,
      anchorX: weightedX / weight, baseline: maxY + 1, left, right };
  });
  const maxHeight = Math.max(...bounds.map(b => b.y1 - b.y0));
  const maxRadius = Math.max(...bounds.map(b => Math.max(b.anchorX - b.x0, b.x1 - b.anchorX)));
  const scale = Math.min(450 / maxHeight, 235 / maxRadius);
  const frames = bounds.map(b => {
    const output = new PNG({ width: size, height: size });
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const sx = (x - 256) / scale + b.anchorX, sy = (y - 478) / scale + b.baseline;
      if (sx < b.left || sx >= b.right) continue;
      const offset = (y * size + x) * 4;
      const alpha = sample(source, sx, sy, 3);
      if (alpha < 10) continue;
      for (let c = 0; c < 3; c++) output.data[offset + c] = Math.round(sample(source, sx, sy, c));
      output.data[offset + 3] = Math.round(alpha);
    }
    return output;
  });
  const atlas = new PNG({ width: size * 4, height: size * 4 });
  const poses = [frames[0]];
  for (const target of frames.slice(1)) for (let step = 1; step <= 4; step++) {
    const t = step / 4, pose = new PNG({ width: size, height: size });
    for (let pixel = 0; pixel < size * size; pixel++) {
      const i = pixel * 4, a0 = frames[0].data[i + 3] / 255, a1 = target.data[i + 3] / 255;
      const alpha = a0 * (1 - t) + a1 * t;
      if (!alpha) continue;
      for (let c = 0; c < 3; c++) pose.data[i + c] = Math.round(
        (frames[0].data[i + c] * a0 * (1 - t) + target.data[i + c] * a1 * t) / alpha);
      pose.data[i + 3] = Math.round(alpha * 255);
    }
    poses.push(pose);
  }
  poses.forEach((frame, index) => PNG.bitblt(frame, atlas, 0, 0, size, size, (index % 4) * size, Math.floor(index / 4) * size));
  fs.writeFileSync(path.join(directory, `${character}-poses.png`), PNG.sync.write(atlas));
  fs.writeFileSync(path.join(directory, `${character}-idle.png`), PNG.sync.write(frames[0]));
  const qa = new PNG({ width: size * 4, height: size * 2 });
  for (let y = 0; y < qa.height; y++) for (let x = 0; x < qa.width; x++) {
    const frame = frames[Math.floor(x / size)], i = ((y % size) * size + x % size) * 4;
    const a = frame.data[i + 3] / 255, q = (y * qa.width + x) * 4;
    const background = y < size ? [247, 239, 217] : [12, 25, 47];
    for (let c = 0; c < 3; c++) qa.data[q + c] = Math.round(frame.data[i + c] * a + background[c] * (1 - a));
    qa.data[q + 3] = 255;
  }
  fs.writeFileSync(path.join(directory, `${character}-qa.png`), PNG.sync.write(qa));
  return { sourceSize: [source.width, source.height], frameSize: [size, size], frames: 13,
    order: ['idle', 'idle-to-blink:1..4', 'idle-to-hello:5..8', 'idle-to-cozy:9..12'],
    sourceBounds: bounds, sharedScale: scale, baseline: 478, pivot: [0.5, 478 / 512],
    unusedCells: [13, 14, 15], transparency: 'Generated alpha retained; alpha below 10 removed as fringe noise.' };
}
const result = { bibi: prepare('bibi'), bella: prepare('bella') };
const cupSource = path.join(directory, 'leaf-cup-generated.png');
if (fs.existsSync(cupSource)) {
  const source = PNG.sync.read(fs.readFileSync(cupSource));
  const cup = new PNG({ width: 512, height: 342 });
  for (let y = 0; y < cup.height; y++) for (let x = 0; x < cup.width; x++) {
    for (let c = 0; c < 4; c++) cup.data[(y * cup.width + x) * 4 + c] = Math.round(
      sample(source, x * source.width / cup.width, y * source.height / cup.height, c));
  }
  fs.writeFileSync(path.join(directory, 'leaf-cup.png'), PNG.sync.write(cup));
}
fs.writeFileSync(path.join(directory, 'registration.json'), JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
