/* global __dirname */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const sceneForChoice = { wave: 'daisy-garden', buzz: 'daisy-garden', 'share-dewdrop': 'dewdrop',
  'leaf-cup': 'dewdrop', walk: 'evening-path', flutter: 'evening-path',
  'wave-goodnight': 'goodnight-promise', 'blow-kiss': 'goodnight-promise', ending: 'goodnight-promise' };
const reactionForChoice = { wave: 'bibi-bella.wave', buzz: 'bibi-bella.buzz',
  'share-dewdrop': 'bibi-bella.share', 'leaf-cup': 'bibi-bella.leaf-cup', walk: 'bibi-bella.walk',
  flutter: 'bibi-bella.flutter', 'wave-goodnight': 'bibi-bella.goodnight-wave', 'blow-kiss': 'bibi-bella.kiss' };

/** Decode final PCM samples, rather than trusting the filename or generator settings. */
function inspectWave(bytes, filename, expectedFormat = {}) {
  const fail = message => { throw new Error(`${message}: ${filename}`); };
  if (bytes.length < 12 || bytes.toString('ascii', 0, 4) !== 'RIFF'
    || bytes.toString('ascii', 8, 12) !== 'WAVE') fail('Not a WAV');
  if (bytes.readUInt32LE(4) + 8 !== bytes.length) fail('Invalid RIFF size');
  let format;
  let pcm;
  let offset = 12;
  while (offset < bytes.length) {
    if (offset + 8 > bytes.length) fail('Truncated chunk header');
    const id = bytes.toString('ascii', offset, offset + 4);
    const length = bytes.readUInt32LE(offset + 4);
    const start = offset + 8;
    const end = start + length;
    if (end + length % 2 > bytes.length) fail('Truncated chunk');
    if (id === 'fmt ') {
      if (format) fail('Duplicate format chunk');
      format = bytes.subarray(start, end);
    }
    if (id === 'data') {
      if (pcm) fail('Duplicate PCM chunk');
      pcm = bytes.subarray(start, end);
    }
    offset = end + length % 2;
  }
  if (!format || format.length < 16 || !pcm || !pcm.length) fail('Missing PCM format or samples');
  const encoding = format.readUInt16LE(0);
  const channels = format.readUInt16LE(2);
  const sampleRate = format.readUInt32LE(4);
  const byteRate = format.readUInt32LE(8);
  const blockAlign = format.readUInt16LE(12);
  const bitsPerSample = format.readUInt16LE(14);
  if (encoding !== 1 || channels !== 1 || bitsPerSample !== 16 || sampleRate < 8000
    || sampleRate > 96000) fail('Expected mono PCM16 speech');
  if (blockAlign !== channels * bitsPerSample / 8 || byteRate !== sampleRate * blockAlign
    || pcm.length % blockAlign !== 0) fail('Invalid PCM alignment');
  for (const [key, actual] of Object.entries({ sampleRate, channels, bitsPerSample })) {
    if (expectedFormat[key] !== undefined && expectedFormat[key] !== actual) {
      fail(`Unexpected ${key}; expected ${expectedFormat[key]}, measured ${actual}`);
    }
  }
  let maximum = 0;
  let sumSquares = 0;
  let clippedSamples = 0;
  for (let sampleOffset = 0; sampleOffset < pcm.length; sampleOffset += 2) {
    const sample = pcm.readInt16LE(sampleOffset);
    maximum = Math.max(Math.abs(sample), maximum);
    sumSquares += sample * sample;
    if (sample === -32768 || sample === 32767) clippedSamples += 1;
  }
  if (!maximum) fail('Silent narration');
  if (clippedSamples) fail('Clipped narration');
  const frames = pcm.length / blockAlign;
  const peak = maximum / 32768;
  const rms = Math.sqrt(sumSquares / frames) / 32768;
  return { durationMs: Math.round(frames * 1000 / sampleRate), frames, sampleRate, channels, bitsPerSample,
    encoding: 'PCM signed 16-bit little-endian', bytes: bytes.length, peak, peakDbfs: 20 * Math.log10(peak),
    rms, rmsDbfs: 20 * Math.log10(rms), clippedSamples,
    sha256: crypto.createHash('sha256').update(bytes).digest('hex') };
}

function inspectNarration() {
  const ledger = JSON.parse(fs.readFileSync(path.join(__dirname, 'script.json'), 'utf8'));
  if (!ledger.voice?.voiceId || !Array.isArray(ledger.cues) || !ledger.cues.length) {
    throw new Error('The script ledger needs a voice identity and actual cues');
  }
  const ids = new Set();
  const filenames = new Set();
  const clips = ledger.cues.map(cue => {
    if (ids.has(cue.narrationId) || filenames.has(cue.filename)) {
      throw new Error(`Duplicate narration ID or filename: ${cue.narrationId}`);
    }
    if (!/^[a-z0-9-]+\.wav$/.test(cue.filename)) throw new Error(`Invalid clip filename: ${cue.filename}`);
    ids.add(cue.narrationId);
    filenames.add(cue.filename);
    const measured = inspectWave(fs.readFileSync(path.join(__dirname, cue.filename)), cue.filename, ledger.audioFormat);
    return { ...cue, sceneId: cue.sceneId ?? sceneForChoice[cue.narrationId.split('.')[0]],
      ...(cue.narrationId.endsWith('.response') ? { reactionId: reactionForChoice[cue.narrationId.split('.')[0]] } : {}),
      ...measured };
  });
  const formats = [...new Set(clips.map(clip => `${clip.sampleRate} Hz mono ${clip.bitsPerSample}-bit PCM`))];
  const record = { schemaVersion: 1, authoredAt: ledger.authoredAt, voice: ledger.voice,
    sourceScript: ledger.source,
    decodeCheck: `${clips.length} RIFF files decoded to nonzero, unclipped ${formats.join('; ')}`,
    listeningCheck: ledger.listeningCheck ?? 'Unreviewed: file inspection does not establish audible quality',
    nativePlayback: ledger.nativePlayback ?? 'Unverified',
    rightsCheck: ledger.rightsCheck ?? 'Unverified: no usage terms recorded in the script ledger', clips };
  const lines = ["import type { StoryNarrationClip } from '@/services/storyNarration.types';", '',
    '/** Bundled authored storytelling. Listening and device acceptance are recorded in production.json. */',
    'export const bibiBellaNarration: Readonly<Record<string, StoryNarrationClip>> = {'];
  for (const clip of clips) {
    lines.push(`  ${JSON.stringify(clip.narrationId)}: { source: require(${JSON.stringify('@/assets/audio/narration/bibi-bella/' + clip.filename)}),`,
      `    text: ${JSON.stringify(clip.text)}, durationMs: ${clip.durationMs}, voiceId: ${JSON.stringify(ledger.voice.voiceId)} },`);
  }
  lines.push('};', '');
  // Do not publish a registry or production record until every real clip has passed.
  fs.writeFileSync(path.join(__dirname, 'production.json'), JSON.stringify(record, null, 2) + '\n');
  fs.writeFileSync(path.resolve(__dirname, '../../../../src/content/bibiBellaAudio.ts'), lines.join('\n'));
  console.log(JSON.stringify({ clips: clips.length, totalDurationMs: clips.reduce((sum, clip) => sum + clip.durationMs, 0),
    bytes: clips.reduce((sum, clip) => sum + clip.bytes, 0), clippedSamples: clips.reduce((sum, clip) => sum + clip.clippedSamples, 0) }));
}

module.exports = { inspectWave };
if (require.main === module) inspectNarration();
