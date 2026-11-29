/* Independent PCM inspection and silent browser decoding; never starts playback. */
/* global __dirname */
'use strict';

const assert = require('node:assert/strict');
const { Buffer } = require('node:buffer');
const crypto = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const root = path.resolve(__dirname, '../..');
const instrumental = process.argv.includes('--instrumental');
const output = path.join(root, instrumental ? '.artifacts/instrumental' : '.artifacts/music-box');
const basename = instrumental ? 'a-little-light-at-home-instrumental' : 'a-little-light-at-home';
const stemNames = instrumental ? ['piano', 'strings'] : ['melody', 'accompaniment'];
const sources = {
  loop: path.join(root, 'assets/audio/music', `${basename}-loop.wav`),
  preview: path.join(output, `${basename}-preview.wav`),
  [stemNames[0]]: path.join(output, `${basename}-${stemNames[0]}.wav`),
  [stemNames[1]]: path.join(output, `${basename}-${stemNames[1]}.wav`),
};
const delay = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));
const relative = filename => path.relative(root, filename).split(path.sep).join('/');
const dbfs = value => value > 0 ? 20 * Math.log10(value) : null;

function parseWave(buffer) {
  assert.ok(buffer.length >= 12, 'WAVE header is truncated');
  assert.equal(buffer.toString('ascii', 0, 4), 'RIFF', 'Expected RIFF');
  assert.equal(buffer.toString('ascii', 8, 12), 'WAVE', 'Expected WAVE');
  assert.equal(buffer.readUInt32LE(4) + 8, buffer.length, 'RIFF length mismatch');
  let format;
  let data;
  const chunks = [];
  let offset = 12;
  while (offset < buffer.length) {
    assert.ok(offset + 8 <= buffer.length, 'Chunk header is truncated');
    const id = buffer.toString('ascii', offset, offset + 4);
    const size = buffer.readUInt32LE(offset + 4);
    const start = offset + 8;
    assert.ok(start + size <= buffer.length, `${id} chunk is truncated`);
    chunks.push({ id, sizeBytes: size });
    if (id === 'fmt ') {
      assert.ok(!format, 'Duplicate fmt chunk');
      assert.ok(size >= 16, 'PCM format is truncated');
      format = {
        encodingCode: buffer.readUInt16LE(start),
        channels: buffer.readUInt16LE(start + 2),
        sampleRateHz: buffer.readUInt32LE(start + 4),
        byteRate: buffer.readUInt32LE(start + 8),
        blockAlign: buffer.readUInt16LE(start + 12),
        bitDepth: buffer.readUInt16LE(start + 14),
      };
    }
    if (id === 'data') {
      assert.ok(!data, 'Multiple data chunks are unsupported');
      data = { offset: start, length: size };
    }
    offset = start + size + (size & 1);
  }
  assert.ok(format && data, 'Missing fmt or data chunk');
  assert.equal(format.encodingCode, 1, 'Expected uncompressed integer PCM');
  assert.equal(format.bitDepth, 16, 'Expected signed 16-bit PCM');
  assert.ok(format.channels > 0 && format.sampleRateHz > 0, 'Invalid PCM format');
  assert.equal(format.blockAlign, format.channels * 2, 'PCM alignment mismatch');
  assert.equal(format.byteRate, format.sampleRateHz * format.blockAlign, 'PCM rate mismatch');
  assert.equal(data.length % format.blockAlign, 0, 'Partial PCM frame');
  assert.ok(data.length > 0, 'Empty PCM data');
  return { buffer, format, data, chunks, frames: data.length / format.blockAlign };
}

function sample(wave, frame, channel) {
  return wave.buffer.readInt16LE(wave.data.offset + frame * wave.format.blockAlign + channel * 2);
}

function inspect(filename) {
  const wave = parseWave(fs.readFileSync(filename));
  const { frames, format } = wave;
  const channels = [];
  for (let channel = 0; channel < format.channels; channel++) {
    let sum = 0;
    let squared = 0;
    let peak = 0;
    let clippedSamples = 0;
    let maxStep = 0;
    let firstEnergy = 0;
    let lastEnergy = 0;
    const edgeFrames = Math.min(frames, Math.round(format.sampleRateHz * 0.1));
    const steps = new Uint32Array(65536);
    let previous = sample(wave, 0, channel);
    for (let frame = 0; frame < frames; frame++) {
      const value = sample(wave, frame, channel);
      sum += value;
      squared += value * value;
      peak = Math.max(peak, Math.abs(value));
      if (value === -32768 || value === 32767) clippedSamples++;
      if (frame < edgeFrames) firstEnergy += value * value;
      if (frame >= frames - edgeFrames) lastEnergy += value * value;
      if (frame > 0) {
        const step = Math.abs(value - previous);
        steps[step]++;
        maxStep = Math.max(maxStep, step);
      }
      previous = value;
    }
    let percentileStep = 0;
    let cumulative = 0;
    const target = Math.ceil((frames - 1) * 0.999);
    for (; percentileStep < steps.length - 1; percentileStep++) {
      cumulative += steps[percentileStep];
      if (cumulative >= target) break;
    }
    const seamJump = Math.abs(sample(wave, 0, channel) - sample(wave, frames - 1, channel));
    const amplitude = peak / 32768;
    const rms = Math.sqrt(squared / frames) / 32768;
    channels.push({
      channel: channel + 1, samplePeak: amplitude, samplePeakDbfs: dbfs(amplitude),
      rms, rmsDbfs: dbfs(rms), dc: sum / frames / 32768, clippedSamples,
      firstSample: sample(wave, 0, channel), lastSample: sample(wave, frames - 1, channel),
      first100msRms: Math.sqrt(firstEnergy / edgeFrames) / 32768,
      last100msRms: Math.sqrt(lastEnergy / edgeFrames) / 32768,
      adjacentStepMaximum: maxStep / 32768,
      adjacentStepPercentile999: percentileStep / 32768,
      lastToFirstJump: seamJump / 32768,
      lastToFirstJumpPcm16: seamJump,
      seamCheckLimit: Math.max(0.003, percentileStep / 32768 * 2),
    });
  }
  return {
    wave,
    report: {
      path: relative(filename), fileBytes: wave.buffer.length,
      sha256: crypto.createHash('sha256').update(wave.buffer).digest('hex'),
      container: 'RIFF/WAVE', encoding: 'PCM signed 16-bit little endian',
      ...format, channelCount: format.channels, frames, durationSeconds: frames / format.sampleRateHz,
      chunks: wave.chunks, channels,
    },
  };
}

function reconstruct(loop, melody, accompaniment) {
  assert.deepEqual(melody.format, loop.format, 'Melody format differs from mix');
  assert.deepEqual(accompaniment.format, loop.format, 'Accompaniment format differs from mix');
  assert.equal(melody.frames, loop.frames, 'Melody frame count differs from mix');
  assert.equal(accompaniment.frames, loop.frames, 'Accompaniment frame count differs from mix');
  let maximum = 0;
  let squared = 0;
  let overOne = 0;
  let overTwo = 0;
  const samples = loop.frames * loop.format.channels;
  for (let frame = 0; frame < loop.frames; frame++) {
    for (let channel = 0; channel < loop.format.channels; channel++) {
      const error = sample(loop, frame, channel)
        - sample(melody, frame, channel) - sample(accompaniment, frame, channel);
      maximum = Math.max(maximum, Math.abs(error));
      squared += error * error;
      if (Math.abs(error) > 1) overOne++;
      if (Math.abs(error) > 2) overTwo++;
    }
  }
  return {
    comparedSamples: samples, maximumAbsoluteErrorPcm16: maximum,
    rmsErrorPcm16: Math.sqrt(squared / samples), samplesOverOnePcm16: overOne,
    samplesOverTwoPcm16: overTwo, tolerancePcm16: 2, passed: maximum <= 2,
  };
}

function makeSeamExamples(wave) {
  const { format } = wave;
  const sideFrames = Math.round(format.sampleRateHz * 4);
  assert.ok(wave.frames >= sideFrames * 2, 'Loop is too short for eight-second seam review');
  const excerptFrames = sideFrames * 2;
  const gapFrames = Math.round(format.sampleRateHz * 0.5);
  const frames = excerptFrames * 3 + gapFrames * 2;
  const dataBytes = frames * format.blockAlign;
  const buffer = Buffer.alloc(44 + dataBytes);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(buffer.length - 8, 4);
  buffer.write('WAVEfmt ', 8);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(format.channels, 22);
  buffer.writeUInt32LE(format.sampleRateHz, 24);
  buffer.writeUInt32LE(format.byteRate, 28);
  buffer.writeUInt16LE(format.blockAlign, 32);
  buffer.writeUInt16LE(format.bitDepth, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataBytes, 40);
  const edgeFadeFrames = Math.round(format.sampleRateHz * 0.01);
  const boundarySeconds = [];
  for (let excerpt = 0; excerpt < 3; excerpt++) {
    const start = excerpt * (excerptFrames + gapFrames);
    boundarySeconds.push((start + sideFrames) / format.sampleRateHz);
    for (let frame = 0; frame < excerptFrames; frame++) {
      const sourceFrame = (wave.frames - sideFrames + frame) % wave.frames;
      const envelope = Math.min(1, frame / edgeFadeFrames, (excerptFrames - 1 - frame) / edgeFadeFrames);
      for (let channel = 0; channel < format.channels; channel++) {
        buffer.writeInt16LE(Math.round(sample(wave, sourceFrame, channel) * envelope),
          44 + (start + frame) * format.blockAlign + channel * 2);
      }
    }
  }
  const filename = path.join(output, `${basename}-seam-check.wav`);
  fs.writeFileSync(filename, buffer);
  return { filename, boundarySeconds, description: 'Three four-second tail + four-second head excerpts; '
    + '0.5-second silence separates examples. Only the outer 10 ms of each excerpt is faded; '
    + 'the real loop boundary is copied unchanged.' };
}

async function openCdp() {
  const base = 'http://127.0.0.1:9333';
  const version = await (await fetch(`${base}/json/version`, { signal: AbortSignal.timeout(3000) })).json();
  const tab = await (await fetch(`${base}/json/new?about:blank`, { method: 'PUT' })).json();
  const socket = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let nextId = 0;
  const pending = new Map();
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    const request = pending.get(message.id);
    if (!request) return;
    pending.delete(message.id);
    clearTimeout(request.timeout);
    if (message.error) request.reject(new Error(JSON.stringify(message.error)));
    else request.resolve(message.result);
  };
  const call = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++nextId;
    const timeout = setTimeout(() => { pending.delete(id); reject(new Error(`CDP timeout: ${method}`)); }, 30000);
    pending.set(id, { resolve, reject, timeout });
    socket.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async expression => {
    const result = await call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description
      || result.exceptionDetails.text);
    return result.result.value;
  };
  return {
    browser: version.Browser, call, evaluate,
    close: async () => {
      try { await call('Page.close'); } finally {
        socket.close();
        for (const request of pending.values()) clearTimeout(request.timeout);
      }
    },
  };
}

async function browserDecode(tracks) {
  const server = http.createServer((request, response) => {
    const id = new URL(request.url, 'http://localhost').pathname.slice(1).replace(/\.wav$/, '');
    if (request.url === '/') {
      response.writeHead(200, { 'Content-Type': 'text/html' });
      response.end('<!doctype html><title>Silent audio decoder</title>');
    } else if (Object.hasOwn(tracks, id)) {
      response.writeHead(200, { 'Content-Type': 'audio/wav', 'Cache-Control': 'no-store' });
      fs.createReadStream(tracks[id].filename).pipe(response);
    } else response.writeHead(404).end();
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  let cdp;
  try {
    cdp = await openCdp();
    const origin = `http://127.0.0.1:${server.address().port}`;
    await cdp.call('Page.navigate', { url: `${origin}/` });
    let ready = false;
    for (let attempt = 0; attempt < 50; attempt++) {
      if (await cdp.evaluate(`location.origin === ${JSON.stringify(origin)}`)) { ready = true; break; }
      await delay(100);
    }
    assert.ok(ready, 'Silent decoder page did not load');
    const decoded = {};
    for (const [id, track] of Object.entries(tracks)) {
      decoded[id] = await cdp.evaluate(`(async () => {
        const bytes = await (await fetch('/${id}.wav')).arrayBuffer();
        const context = new OfflineAudioContext(${track.report.channels.length}, 1, ${track.report.sampleRateHz});
        const buffer = await context.decodeAudioData(bytes);
        const channels = [];
        for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
          const pcm = buffer.getChannelData(channel);
          let peak = 0, squared = 0, sum = 0, nonfinite = 0;
          for (const value of pcm) {
            if (!Number.isFinite(value)) nonfinite++;
            peak = Math.max(peak, Math.abs(value)); squared += value * value; sum += value;
          }
          channels.push({samplePeak: peak, rms: Math.sqrt(squared / pcm.length), dc: sum / pcm.length, nonfinite});
        }
        return {sampleRateHz: buffer.sampleRate, frames: buffer.length, durationSeconds: buffer.duration,
          channelCount: buffer.numberOfChannels, channels, method: 'OfflineAudioContext.decodeAudioData; no playback'};
      })()`);
      const result = decoded[id];
      result.comparisonToleranceFullScale = 1 / 32768;
      result.comparisonNote = 'Decoder float normalization may differ by less than one PCM16 amplitude unit.';
      assert.equal(result.frames, track.report.frames, `${id}: browser frame mismatch`);
      assert.equal(result.sampleRateHz, track.report.sampleRateHz, `${id}: browser sample-rate mismatch`);
      assert.equal(result.channelCount, track.report.channels.length, `${id}: browser channel mismatch`);
      for (let channel = 0; channel < result.channelCount; channel++) {
        assert.equal(result.channels[channel].nonfinite, 0, `${id}: nonfinite browser samples`);
        result.channels[channel].differenceFromDirectPcm = {};
        for (const metric of ['samplePeak', 'rms', 'dc']) {
          const difference = Math.abs(result.channels[channel][metric] - track.report.channels[channel][metric]);
          result.channels[channel].differenceFromDirectPcm[metric] = difference;
          assert.ok(difference <= result.comparisonToleranceFullScale,
            `${id}: browser ${metric} differs from direct PCM inspection by more than one PCM16 amplitude unit`);
        }
      }
    }
    return { status: 'passed', browser: cdp.browser, decoded };
  } finally {
    if (cdp) await cdp.close();
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
}

function writeReview(report, seam) {
  const loop = report.files.loop;
  const maximumPeak = Math.max(...loop.channels.map(channel => channel.samplePeakDbfs));
  const html = `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>A Little Light at Home — ${instrumental ? 'instrumental' : 'music box'} review</title>
<style>body{margin:0;background:#101b30;color:#f5efdf;font:18px/1.6 system-ui,sans-serif}main{max-width:760px;margin:auto;padding:38px 24px 64px}h1{line-height:1.25;font-size:34px}h2{font-size:23px;margin-bottom:10px}section{padding:20px 24px;margin:22px 0;background:#1c2b45;border:1px solid #60738b;border-radius:18px}audio{display:block;width:100%;margin:16px 0}a{color:#f2cd8a}p{margin:10px 0}.quiet{color:#c1cbdc;font-size:16px}code{font-size:15px}</style>
<main><h1>A Little Light at Home</h1><p>${instrumental ? 'Acoustic piano and soft strings' : 'A soft music box'} for the Name and Home pages.</p>
<p class="quiet">Original instrumental composition. ${instrumental ? 'Rendered with FluidSynth and GeneralUser GS sampled instruments.' : 'No voices or external samples.'} Listening and native-device playback remain unverified.</p>
<section><h2>Listening preview</h2><p>A gentle entrance and ending for reviewing the whole piece.</p>
<audio controls preload="metadata" src="${basename}-preview.wav"></audio><a href="${basename}-preview.wav" download>Download preview WAV</a></section>
<section><h2>Full game loop</h2><p>The complete 90-second loop repeats when played. Room and note tails continue across its boundary.</p>
<audio controls loop preload="metadata" src="../../assets/audio/music/${basename}-loop.wav"></audio><a href="../../assets/audio/music/${basename}-loop.wav" download>Download loop WAV</a></section>
<section><h2>Hear the loop boundary three times</h2><p>Each example plays the last four seconds, followed immediately by the first four seconds. The real boundary occurs at ${seam.boundarySeconds.map(value => `${value} s`).join(', ')}. Half a second of silence separates examples.</p>
<audio controls preload="metadata" src="${basename}-seam-check.wav"></audio><p class="quiet">Only the outer 10 milliseconds of each excerpt is faded. The loop boundary itself is unchanged.</p></section>
<section><h2>File checks</h2><p>${loop.durationSeconds} seconds · ${loop.sampleRateHz.toLocaleString('en-US')} Hz · stereo · 16-bit PCM WAV<br>Sample peak ${maximumPeak.toFixed(2)} dBFS · zero clipped samples</p>
<p class="quiet">Direct PCM inspection and independent silent browser decoding: ${report.status}. These checks do not replace listening or device review.</p>
<a href="verification.json">Open measured verification results</a></section>
<p class="quiet">Nothing plays automatically. Starting one player pauses the others.</p></main>
<script>const players=[...document.querySelectorAll('audio')];for(const player of players){player.addEventListener('play',()=>{for(const other of players){if(other!==player)other.pause();}});}</script></html>`;
  fs.writeFileSync(path.join(output, 'review.html'), html);
}

async function main() {
  fs.mkdirSync(output, { recursive: true });
  const tracks = {};
  for (const [id, filename] of Object.entries(sources)) {
    for (let attempt = 0; !fs.existsSync(filename) && attempt < 120; attempt++) await delay(500);
    const track = inspect(filename);
    tracks[id] = { filename, ...track };
  }
  const seam = makeSeamExamples(tracks.loop.wave);
  tracks.seamExamples = { filename: seam.filename, ...inspect(seam.filename) };
  const checks = [];
  const check = (name, passed) => checks.push({ name, passed });
  for (const [id, track] of Object.entries(tracks)) {
    const { report: file } = track;
    check(`${id}: stereo 44.1 kHz PCM16`, file.sampleRateHz === 44100 && file.channels.length === 2 && file.bitDepth === 16);
    check(`${id}: no clipped PCM samples`, file.channels.every(channel => channel.clippedSamples === 0));
    check(`${id}: non-silent audio`, file.channels.every(channel => channel.rms > 0.0001));
    check(`${id}: absolute DC below 0.001`, file.channels.every(channel => Math.abs(channel.dc) < 0.001));
  }
  check('loop: exactly 90 seconds', tracks.loop.report.frames === 90 * tracks.loop.report.sampleRateHz);
  check('loop: sample peak no higher than -7.9 dBFS', tracks.loop.report.channels.every(channel => channel.samplePeakDbfs <= -7.9));
  check('loop: boundary step within two times adjacent-step P99.9 or 0.003 full scale',
    tracks.loop.report.channels.every(channel => channel.lastToFirstJump <= channel.seamCheckLimit));
  const stemReconstruction = reconstruct(tracks.loop.wave, tracks[stemNames[0]].wave, tracks[stemNames[1]].wave);
  check('stems: sum reconstructs mix within two PCM16 values', stemReconstruction.passed);
  const browser = await browserDecode(tracks);
  check('browser: all five WAVs decode; signal measurements agree within one PCM16 amplitude unit', browser.status === 'passed');
  const report = {
    status: checks.every(item => item.passed) ? 'passed' : 'failed', checkedAtUtc: new Date().toISOString(),
    inspector: 'tools/audio/review-music-box.cjs', checks,
    files: Object.fromEntries(Object.entries(tracks).map(([id, track]) => [id, track.report])),
    stemReconstruction, browser,
    seamExamples: { path: relative(seam.filename), boundarySeconds: seam.boundarySeconds, description: seam.description },
    listening: 'unverified; no audible playback was started',
    targetAppPlayback: 'unverified; no runtime integration or installed-device test',
    limitations: ['Sample peaks are measured; intersample true peak and perceptual loudness are not measured.',
      'Numeric seam continuity and successful decoding do not establish an inaudible or musically natural loop.'],
  };
  fs.writeFileSync(path.join(output, 'verification.json'), `${JSON.stringify(report, null, 2)}\n`);
  writeReview(report, seam);
  console.log(JSON.stringify({ status: report.status, checks: checks.length,
    failed: checks.filter(item => !item.passed), stemReconstruction,
    review: relative(path.join(output, 'review.html')), verification: relative(path.join(output, 'verification.json')) }, null, 2));
  if (report.status !== 'passed') process.exitCode = 1;
}

main().catch(error => { console.error(error); process.exitCode = 1; });
