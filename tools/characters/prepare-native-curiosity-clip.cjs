/* Bake alpha-preserving intermediate frames for the native Image renderer. */
const fs = require('node:fs');
const crypto = require('node:crypto');
const { PNG } = require('pngjs');
const [inputPath, outputPath] = process.argv.slice(2);
if (!outputPath) throw new Error('Usage: node prepare-native-curiosity-clip.cjs <four-cell-atlas> <native-atlas>');
const source = PNG.sync.read(fs.readFileSync(inputPath));
if (source.width !== 2048 || source.height !== 512) throw new Error('Expected four 512-square registered cells');
const size = 256, atlas = new PNG({ width: size * 4, height: size * 4 });
let checkedOpaquePixels = 0, checkedAlphaPixels = 0;
for (let frame = 0; frame < 13; frame++) {
  const position = frame / 4, from = Math.min(3, Math.floor(position)), to = Math.min(3, from + 1);
  const mix = position - from;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const a = ((y * 2 + 1) * source.width + from * 512 + x * 2 + 1) * 4;
    const b = ((y * 2 + 1) * source.width + to * 512 + x * 2 + 1) * 4;
    const out = ((Math.floor(frame / 4) * size + y) * atlas.width + (frame % 4) * size + x) * 4;
    const alphaA = source.data[a + 3] / 255, alphaB = source.data[b + 3] / 255;
    const alpha = alphaA * (1 - mix) + alphaB * mix;
    atlas.data[out + 3] = Math.round(alpha * 255);
    if (atlas.data[out + 3] < Math.min(source.data[a + 3], source.data[b + 3])
      || atlas.data[out + 3] > Math.max(source.data[a + 3], source.data[b + 3])) {
      throw new Error('Interpolation changed alpha beyond the two source poses');
    }
    checkedAlphaPixels++;
    for (let c = 0; c < 3; c++) atlas.data[out + c] = alpha === 0 ? 0
      : Math.round((source.data[a + c] * alphaA * (1 - mix) + source.data[b + c] * alphaB * mix) / alpha);
    if (source.data[a + 3] === 255 && source.data[b + 3] === 255) {
      if (atlas.data[out + 3] !== 255) throw new Error('Opaque overlap lost alpha during interpolation');
      checkedOpaquePixels++;
    }
  }
}
const encoded = PNG.sync.write(atlas);
fs.writeFileSync(outputPath, encoded);
const report = { inputPath, outputPath, width: atlas.width, height: atlas.height, cellSize: size,
  columns: 4, rows: 4, frames: 13, unusedTransparentCells: 3, decodedRgbaBytes: atlas.width * atlas.height * 4,
  interpolation: 'linear premultiplied RGBA, four steps between each authored pose',
  sourceSha256: crypto.createHash('sha256').update(fs.readFileSync(inputPath)).digest('hex'),
  encodedSha256: crypto.createHash('sha256').update(encoded).digest('hex'),
  checks: { opaqueOverlapPreserved: true, checkedOpaquePixels, alphaWithinSourceBounds: true, checkedAlphaPixels },
  note: 'Select one baked frame at full opacity; no native source-over image crossfade.' };
fs.writeFileSync(outputPath.replace(/\.png$/, '-registration.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ outputPath, frames: 13, checkedOpaquePixels }));
