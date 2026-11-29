/* Original music-box composition and modal synthesis. No external samples. */
/* global __dirname */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { Buffer } = require('node:buffer');

const root = path.resolve(__dirname, '../..');
const output = path.join(root, 'assets/audio/music');
const authoring = path.join(root, '.artifacts/music-box');
const sampleRate = 44100;
const secondsPerBeat = 60 / 64;
const bars = 32;
const duration = bars * 3 * secondsPerBeat;
const frames = Math.round(duration * sampleRate);
fs.mkdirSync(output, { recursive: true });
fs.mkdirSync(authoring, { recursive: true });

// Each voicing is bass / fifth / inner third / ninth or upper extension.
// Long, connected 8-bar phrases in D major with relative-minor shading.
const chords = [
  ['D4', 'A4', 'F#4', 'E5'], ['C#4', 'A4', 'E4', 'B4'],
  ['B3', 'F#4', 'D4', 'A4'], ['F#3', 'C#5', 'A4', 'E5'],
  ['G3', 'D5', 'B4', 'A4'], ['F#3', 'A4', 'D4', 'E5'],
  ['E4', 'B4', 'G4', 'F#5'], ['A3', 'E5', 'B4', 'D5'],
  ['D4', 'A4', 'F#4', 'E5'], ['C#4', 'A4', 'E4', 'B4'],
  ['B3', 'F#4', 'D4', 'A4'], ['F#3', 'C#5', 'A4', 'E5'],
  ['G3', 'D5', 'B4', 'A4'], ['F#3', 'A4', 'D4', 'E5'],
  ['E4', 'B4', 'G4', 'F#5'], ['A3', 'E5', 'C#5', 'B4'],
  ['G3', 'D5', 'B4', 'F#5'], ['F#3', 'A4', 'D4', 'E5'],
  ['C#4', 'A4', 'E4', 'B4'], ['B3', 'F#4', 'D4', 'A4'],
  ['E4', 'B4', 'G4', 'F#5'], ['G3', 'D5', 'B4', 'A4'],
  ['A3', 'E5', 'B4', 'D5'], ['A3', 'E5', 'C#5', 'B4'],
  ['D4', 'A4', 'F#4', 'E5'], ['C#4', 'A4', 'E4', 'B4'],
  ['B3', 'F#4', 'D4', 'A4'], ['F#3', 'C#5', 'A4', 'E5'],
  ['G3', 'D5', 'B4', 'A4'], ['F#3', 'A4', 'D4', 'E5'],
  ['E4', 'B4', 'G4', 'F#5'], ['A3', 'E5', 'B4', 'C#5'],
];

// [beat inside bar, pitch, relative velocity]. The pauses are intentional.
const melody = [
  [[0.5, 'F#5', .66], [1.5, 'E5', .54], [2, 'A5', .61]],
  [[0.5, 'E5', .59], [2, 'C#5', .50]],
  [[0.5, 'D5', .63], [1.5, 'F#5', .61], [2.5, 'A5', .51]],
  [[0.5, 'G#5', .54], [1.5, 'F#5', .57]],
  [[0.5, 'B5', .61], [1.5, 'A5', .55], [2.5, 'F#5', .49]],
  [[0.5, 'E5', .57], [2, 'D5', .50]],
  [[0.5, 'E5', .57], [1.5, 'G5', .54], [2, 'F#5', .48]],
  [[0.5, 'E5', .52], [2, 'C#5', .43]],
  [[0.5, 'F#5', .64], [1.5, 'E5', .51], [2, 'A5', .59]],
  [[0.5, 'B5', .58], [1.5, 'A5', .53], [2.5, 'E5', .46]],
  [[0.5, 'F#5', .59], [1.5, 'D5', .51]],
  [[0.5, 'C#5', .51], [1.5, 'E5', .48], [2.5, 'F#5', .44]],
  [[0.5, 'G5', .58], [1.5, 'F#5', .51], [2, 'D5', .48]],
  [[0.5, 'E5', .53], [1.5, 'F#5', .52]],
  [[0.5, 'G5', .56], [1.5, 'B5', .52], [2.5, 'A5', .46]],
  [[0.5, 'E5', .51]],
  [[0.5, 'B5', .61], [1.5, 'A5', .55], [2.5, 'D6', .49]],
  [[0.5, 'A5', .57], [2, 'F#5', .50]],
  [[0.5, 'E5', .55], [1.5, 'F#5', .54], [2.5, 'A5', .48]],
  [[0.5, 'F#5', .56], [1.5, 'D5', .48]],
  [[0.5, 'G5', .56], [1.5, 'F#5', .49], [2, 'E5', .48]],
  [[0.5, 'D5', .54], [2, 'B4', .44]],
  [[0.5, 'D5', .52], [1.5, 'E5', .51], [2.5, 'F#5', .45]],
  [[0.5, 'E5', .49]],
  [[0.5, 'F#5', .60], [1.5, 'E5', .50], [2, 'A5', .55]],
  [[0.5, 'E5', .53], [2, 'C#5', .46]],
  [[0.5, 'D5', .56], [1.5, 'F#5', .54], [2.5, 'A5', .47]],
  [[0.5, 'F#5', .53], [1.5, 'E5', .46]],
  [[0.5, 'G5', .54], [1.5, 'F#5', .47], [2, 'D5', .45]],
  [[0.5, 'E5', .49], [1.5, 'D5', .46]],
  [[0.5, 'B4', .48], [1.5, 'D5', .48], [2.5, 'F#5', .43]],
  [[0.5, 'E5', .45], [1.5, 'C#5', .39]],
];

function midi(pitch) {
  const match = /^([A-G])(#?)(\d)$/.exec(pitch);
  if (!match) throw new Error(`Invalid pitch: ${pitch}`);
  return (Number(match[3]) + 1) * 12
    + { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[match[1]]
    + (match[2] ? 1 : 0);
}

const events = [];
for (let bar = 0; bar < bars; bar++) {
  // Four softly plucked notes, slightly behind the grid; no beat layer.
  const positions = [0, .75, 1.5, 2.25];
  chords[bar].forEach((pitch, voice) => events.push({
    part: 'accompaniment', bar: bar + 1, beat: positions[voice], pitch,
    time: (bar * 3 + positions[voice]) * secondsPerBeat + .028 + (voice % 2) * .008,
    velocity: [.34, .25, .28, .22][voice] * (1 + .035 * Math.sin(bar * 1.8)),
    pan: [-.28, .22, -.12, .30][voice],
  }));
  melody[bar].forEach(([beat, pitch, velocity], note) => events.push({
    part: 'melody', bar: bar + 1, beat, pitch,
    time: (bar * 3 + beat) * secondsPerBeat + .04 + .009 * Math.sin(bar + note * 1.3),
    velocity, pan: .06 + .07 * Math.sin(bar * .4),
  }));
}

const cache = new Map();
function tine(pitch) {
  if (cache.has(pitch)) return cache.get(pitch);
  const number = midi(pitch);
  const frequency = 440 * 2 ** ((number - 69) / 12);
  const decay = 1.48 * (440 / frequency) ** .30;
  const length = Math.ceil((decay * 8 + .03) * sampleRate);
  const samples = new Float64Array(length);
  // A softly struck steel tine with brief inharmonic upper modes.
  const modes = [[1, 1, decay], [2.001, .20, decay * .34],
    [2.756, .095, .16], [4.002, .038, .22], [5.404, .014, .075],
    [1.0012, .065, decay * .8]];
  for (let i = 0; i < length; i++) {
    const t = i / sampleRate;
    let value = 0;
    for (const [ratio, amplitude, tau] of modes) {
      value += amplitude * Math.sin(2 * Math.PI * frequency * ratio * t)
        * Math.exp(-t / tau);
    }
    // A 6ms rounded onset avoids an impulse; the final 25ms is also tapered.
    const attack = 1 - Math.exp(-t / .006);
    const release = Math.min(1, (length - 1 - i) / (sampleRate * .025));
    samples[i] = value * attack * Math.max(0, release);
  }
  cache.set(pitch, samples);
  return samples;
}

function renderPart(part) {
  const left = new Float64Array(frames);
  const right = new Float64Array(frames);
  for (const event of events.filter(event => event.part === part)) {
    const samples = tine(event.pitch);
    const start = Math.round(event.time * sampleRate);
    const l = Math.cos((event.pan + 1) * Math.PI / 4) * event.velocity;
    const r = Math.sin((event.pan + 1) * Math.PI / 4) * event.velocity;
    for (let j = 0; j < samples.length; j++) {
      // Preserve note tails across the loop using a circular timeline.
      const index = (start + j) % frames;
      left[index] += samples[j] * l;
      right[index] += samples[j] * r;
    }
  }
  // Stereo finite-impulse-response room. Circular reads preserve the wrap's
  // reverb decay exactly; no arbitrary end fade or doubled crossfade beats.
  const wetLeft = new Float64Array(frames);
  const wetRight = new Float64Array(frames);
  const taps = [.037, .053, .079, .113, .157, .211, .283, .367,
    .463, .587, .733, .911, 1.117, 1.351, 1.613, 1.913, 2.239];
  for (let tap = 0; tap < taps.length; tap++) {
    const delayLeft = Math.round(taps[tap] * sampleRate);
    const delayRight = Math.round((taps[tap] + .011 + tap * .0007) * sampleRate);
    const gain = .071 * Math.exp(-taps[tap] / .85);
    for (let i = 0; i < frames; i++) {
      const a = (i - delayLeft + frames) % frames;
      const b = (i - delayRight + frames) % frames;
      wetLeft[i] += (left[a] * .65 + right[a] * .35) * gain;
      wetRight[i] += (right[b] * .65 + left[b] * .35) * gain;
    }
  }
  for (let i = 0; i < frames; i++) {
    left[i] += wetLeft[i];
    right[i] += wetRight[i];
  }
  return [left, right];
}

console.log('Rendering original music-box parts...');
const tune = renderPart('melody');
const chordsAudio = renderPart('accompaniment');
let peak = 0;
for (let i = 0; i < frames; i++) {
  for (let channel = 0; channel < 2; channel++) {
    peak = Math.max(peak, Math.abs(tune[channel][i] + chordsAudio[channel][i]));
  }
}
const gain = 10 ** (-8 / 20) / peak;

function writeWave(file, channels, level, fade = false) {
  const bytes = frames * 4;
  const wav = Buffer.alloc(44 + bytes);
  wav.write('RIFF', 0); wav.writeUInt32LE(36 + bytes, 4); wav.write('WAVE', 8);
  wav.write('fmt ', 12); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(2, 22); wav.writeUInt32LE(sampleRate, 24);
  wav.writeUInt32LE(sampleRate * 4, 28); wav.writeUInt16LE(4, 32);
  wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(bytes, 40);
  for (let i = 0; i < frames; i++) {
    const time = i / sampleRate;
    const envelope = fade
      ? Math.sin(Math.min(1, time / 1.2) * Math.PI / 2) ** 2
        * Math.sin(Math.min(1, (duration - time) / 4) * Math.PI / 2) ** 2
      : 1;
    for (let channel = 0; channel < 2; channel++) {
      const value = channels[channel][i] * level * envelope;
      if (Math.abs(value) >= 1) throw new Error('Clipping in ' + file);
      wav.writeInt16LE(Math.round(value * 32767), 44 + (i * 2 + channel) * 2);
    }
  }
  fs.writeFileSync(file, wav);
  return { path: path.relative(root, file).replaceAll('\\', '/'),
    fileBytes: wav.length, sha256: crypto.createHash('sha256').update(wav).digest('hex') };
}

const mix = [new Float64Array(frames), new Float64Array(frames)];
for (let channel = 0; channel < 2; channel++) {
  for (let i = 0; i < frames; i++) mix[channel][i] = tune[channel][i] + chordsAudio[channel][i];
}
const files = [
  writeWave(path.join(output, 'a-little-light-at-home-loop.wav'), mix, gain),
  writeWave(path.join(authoring, 'a-little-light-at-home-preview.wav'), mix, gain, true),
  writeWave(path.join(authoring, 'a-little-light-at-home-melody.wav'), tune, gain),
  writeWave(path.join(authoring, 'a-little-light-at-home-accompaniment.wav'), chordsAudio, gain),
];
fs.writeFileSync(path.join(authoring, 'score.json'), JSON.stringify({
  title: 'A Little Light at Home', bpm: 64, meter: '3/4', key: 'D major / B minor',
  bars, durationSeconds: duration, events,
}, null, 2) + '\n');
const record = {
  assetId: 'shared.name-home.music-box', title: 'A Little Light at Home',
  category: 'music', storyId: null, sceneId: null,
  readiness: 'rendered draft; listening and native playback unverified; not integrated',
  productionDate: '2026-10-21',
  provenance: { method: 'original composition and local modal synthesis',
    source: 'tools/audio/compose-music-box.cjs', tool: process.version + ' / Node.js standard library',
    samples: 'none', referenceUse: 'title/context only; recording not auditioned, sampled, or transcribed',
    referenceUrl: 'https://www.youtube.com/watch?v=9mJImkJh7m0' },
  format: { container: 'RIFF/WAVE', encoding: 'PCM signed 16-bit little endian',
    sampleRateHz: sampleRate, channels: 2, bitDepth: 16 },
  composition: { bpm: 64, meter: '3/4', bars, key: 'D major / B minor', noteEvents: events.length },
  loop: { startSample: 0, endSampleExclusive: frames, sampleRateHz: sampleRate,
    startSeconds: 0, endSecondsExclusive: duration,
    construction: 'circular note and room tails; no codec padding or loop crossfade',
    audibleSeamReview: 'unverified' },
  files,
  verification: { metadata: 'pending independent decoded inspection',
    clipping: 'renderer rejects samples at or above full scale',
    browserDecode: 'pending', listening: 'unverified', devicePlayback: 'unverified' },
};
fs.writeFileSync(path.join(output, 'production.json'), JSON.stringify(record, null, 2) + '\n');
console.log(JSON.stringify({ durationSeconds: duration, frames, noteEvents: events.length,
  gain, files }, null, 2));
