const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { PNG } = require('pngjs');
const report = { scope: 'Story-specific asset byte/alpha checks; not ChatGPT pet validation or device playback QA', assets: [] };
for (const name of ['garden-plate', 'bibi-poses', 'bella-poses', 'bibi-idle', 'bella-idle', 'leaf-cup']) {
  const bytes = fs.readFileSync(path.join(__dirname, `${name}.png`));
  const source = PNG.sync.read(bytes);
  let transparent = 0, occupied = 0;
  for (let i = 3; i < source.data.length; i += 4) {
    if (source.data[i] === 0) transparent++;
    else occupied++;
  }
  const result = { name, width: source.width, height: source.height, bytes: bytes.length,
    sha256: crypto.createHash('sha256').update(bytes).digest('hex'), transparentPixels: transparent, occupiedPixels: occupied };
  if (name.endsWith('-poses')) {
    result.cellCounts = Array.from({ length: 16 }, () => 0);
    for (let y = 0; y < source.height; y++) for (let x = 0; x < source.width; x++) {
      if (source.data[(y * source.width + x) * 4 + 3]) result.cellCounts[Math.floor(y / 512) * 4 + Math.floor(x / 512)]++;
    }
    if (!result.cellCounts.slice(0, 13).every(count => count > 0) || !result.cellCounts.slice(13).every(count => count === 0)) {
      throw new Error(`${name}: missing required frame or occupied unused cell`);
    }
  }
  if (name !== 'garden-plate' && transparent === 0) throw new Error(`${name}: expected actual alpha`);
  report.assets.push(result);
}
report.ok = true;
fs.writeFileSync(path.join(__dirname, 'asset-byte-qa.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ ok: report.ok, files: report.assets.length }));
