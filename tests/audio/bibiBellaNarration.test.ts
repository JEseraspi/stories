import { expect, jest, test } from '@jest/globals';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

import { bibiBellaNarration } from '@/content/bibiBellaAudio';
import { bibiBellaCopy } from '@/content/locales/en/bibiBella';

type AudioFormat = { sampleRate: number; channels: number; bitsPerSample: number };
type Measurements = AudioFormat & { durationMs: number; frames: number; bytes: number; peak: number;
  rms: number; peakDbfs: number; rmsDbfs: number; clippedSamples: number; sha256: string };
type Cue = { narrationId: string; assetId: string; storyId: string; filename: string; text: string; loop: boolean };
const directory = path.resolve(process.cwd(), 'assets/audio/narration/bibi-bella');
const ledger = JSON.parse(readFileSync(path.join(directory, 'script.json'), 'utf8')) as {
  voice: { voiceId: string }; audioFormat: AudioFormat; cues: Cue[];
};
const production = JSON.parse(readFileSync(path.join(directory, 'production.json'), 'utf8')) as {
  voice: { voiceId: string }; clips: (Cue & Measurements)[];
};
// Importing the inspector measures samples without publishing a new registry/production record.
const { inspectWave } = jest.requireActual<{
  inspectWave: (bytes: Buffer, filename: string, expectedFormat?: Partial<AudioFormat>) => Measurements;
}>('../../assets/audio/narration/bibi-bella/inspect-narration.cjs');

test('every authored intro, choice label, response, and ending resolves to matching local narration text', () => {
  const keys = Object.keys(bibiBellaCopy).filter(key => /\.(intro|label|response)$/.test(key) || key === 'ending');
  expect(Object.keys(bibiBellaNarration).sort()).toEqual(keys.sort());
  expect(ledger.voice.voiceId).toBe('kokoro-heart-en-us');
  for (const key of keys) {
    const clip = bibiBellaNarration[key]!;
    const expected = key.endsWith('.intro')
      ? `${bibiBellaCopy[key]} ${bibiBellaCopy[key.replace('.intro', '.prompt')]}` : bibiBellaCopy[key];
    expect(clip.text).toBe(expected);
    expect(clip.source).toBeDefined();
    expect(clip.durationMs).toBeGreaterThan(500);
    expect(clip.voiceId).toBe(ledger.voice.voiceId);
  }
});

test('the bundled voice pack matches the exact script, PCM samples, measured timings and recorded hashes', () => {
  expect(production.voice).toEqual(ledger.voice);
  expect(ledger.audioFormat).toEqual({ sampleRate: 24000, channels: 1, bitsPerSample: 16 });
  expect(ledger.cues).toHaveLength(21);
  expect(new Set(ledger.cues.map(cue => cue.narrationId)).size).toBe(ledger.cues.length);
  expect(new Set(ledger.cues.map(cue => cue.assetId)).size).toBe(ledger.cues.length);
  expect(production.clips.map(clip => clip.narrationId).sort()).toEqual(ledger.cues.map(cue => cue.narrationId).sort());
  expect(readdirSync(directory).filter(name => name.endsWith('.wav')).sort())
    .toEqual(ledger.cues.map(cue => cue.filename).sort());
  for (const cue of ledger.cues) {
    const recorded = production.clips.find(clip => clip.narrationId === cue.narrationId)!;
    const bytes = readFileSync(path.join(directory, cue.filename));
    const measured = inspectWave(bytes, cue.filename, ledger.audioFormat);
    expect(recorded).toMatchObject({ narrationId: cue.narrationId, assetId: cue.assetId,
      storyId: cue.storyId, filename: cue.filename, text: cue.text, loop: cue.loop });
    expect(recorded).toMatchObject(measured);
    expect(recorded.sha256).toBe(createHash('sha256').update(bytes).digest('hex'));
    expect(bibiBellaNarration[cue.narrationId]).toMatchObject({
      text: cue.text, durationMs: measured.durationMs, voiceId: ledger.voice.voiceId,
    });
    expect(cue.storyId).toBe('bibi-bella');
    expect(cue.loop).toBe(false);
    expect(measured.peak).toBeGreaterThan(0);
    expect(measured.peak).toBeLessThan(1);
    expect(measured.rms).toBeGreaterThan(0);
    expect(measured.rms).toBeLessThanOrEqual(measured.peak);
    expect(measured.clippedSamples).toBe(0);
  }
});

function wave(samples: number[]) {
  const bytes = Buffer.alloc(44 + samples.length * 2);
  bytes.write('RIFF', 0); bytes.writeUInt32LE(bytes.length - 8, 4); bytes.write('WAVEfmt ', 8);
  bytes.writeUInt32LE(16, 16); bytes.writeUInt16LE(1, 20); bytes.writeUInt16LE(1, 22);
  bytes.writeUInt32LE(24000, 24); bytes.writeUInt32LE(48000, 28);
  bytes.writeUInt16LE(2, 32); bytes.writeUInt16LE(16, 34);
  bytes.write('data', 36); bytes.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((sample, index) => bytes.writeInt16LE(sample, 44 + index * 2));
  return bytes;
}

test('inspection rejects truncated or malformed containers and PCM alignment instead of publishing bad clips', () => {
  const valid = wave([0, 1024, -1024]);
  expect(() => inspectWave(valid.subarray(0, 9), 'short.wav')).toThrow('Not a WAV');
  expect(() => inspectWave(valid.subarray(0, valid.length - 1), 'truncated.wav')).toThrow('Invalid RIFF size');
  const badChunk = Buffer.from(valid); badChunk.writeUInt32LE(100, 40);
  expect(() => inspectWave(badChunk, 'chunk.wav')).toThrow('Truncated chunk');
  const badAlignment = Buffer.from(valid); badAlignment.writeUInt16LE(4, 32);
  expect(() => inspectWave(badAlignment, 'alignment.wav')).toThrow('Invalid PCM alignment');
  const badRate = Buffer.from(valid); badRate.writeUInt32LE(22050, 24); badRate.writeUInt32LE(44100, 28);
  expect(() => inspectWave(badRate, 'rate.wav', { sampleRate: 24000 })).toThrow('Unexpected sampleRate');
});

test('inspection rejects silent speech and saturation at either PCM16 limit', () => {
  expect(() => inspectWave(wave([0, 0, 0]), 'silent.wav')).toThrow('Silent narration');
  expect(() => inspectWave(wave([0, 32767, 0]), 'positive-clipping.wav')).toThrow('Clipped narration');
  expect(() => inspectWave(wave([0, -32768, 0]), 'negative-clipping.wav')).toThrow('Clipped narration');
});
