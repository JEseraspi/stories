/* global __dirname */
// Authoring only. This tool and its model are never imported by the app.
const { Buffer } = require('node:buffer');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { createRequire } = require('node:module');

const projectRoot = path.resolve(__dirname, '../../../..');
const scriptPath = path.resolve(process.argv[2] ?? path.join(__dirname, 'script.json'));
const outputDirectory = path.resolve(process.argv[3] ?? path.join(projectRoot, '.artifacts/narration-authoring/output'));
const toolDirectory = path.resolve(process.argv[4] ?? path.join(projectRoot, '.artifacts/narration-authoring'));
const ledger = JSON.parse(fs.readFileSync(scriptPath, 'utf8'));
const authoringRequire = createRequire(path.join(toolDirectory, 'package.json'));
const { KokoroTTS } = authoringRequire('kokoro-js');
const { phonemize } = authoringRequire('phonemizer');
const { env } = authoringRequire('@huggingface/transformers');
env.cacheDir = path.join(toolDirectory, 'model-cache');
env.useBrowserCache = false;

function pcmWave(samples, sampleRate) {
  const wave = Buffer.alloc(44 + samples.length * 2);
  wave.write('RIFF', 0);
  wave.writeUInt32LE(wave.length - 8, 4);
  wave.write('WAVEfmt ', 8);
  wave.writeUInt32LE(16, 16);
  wave.writeUInt16LE(1, 20);
  wave.writeUInt16LE(1, 22);
  wave.writeUInt32LE(sampleRate, 24);
  wave.writeUInt32LE(sampleRate * 2, 28);
  wave.writeUInt16LE(2, 32);
  wave.writeUInt16LE(16, 34);
  wave.write('data', 36);
  wave.writeUInt32LE(samples.length * 2, 40);
  for (let i = 0; i < samples.length; i++) {
    wave.writeInt16LE(Math.round(samples[i] * 32767), 44 + i * 2);
  }
  return wave;
}

async function main() {
  if (ledger.voice.voiceId !== 'kokoro-heart-en-us' || ledger.voice.modelVoice !== 'af_heart') {
    throw new Error('Expected the approved Heart storyteller profile.');
  }
  fs.mkdirSync(outputDirectory, { recursive: true });
  const mastersDirectory = path.join(outputDirectory, 'masters');
  fs.mkdirSync(mastersDirectory, { recursive: true });
  const tts = await KokoroTTS.from_pretrained(ledger.voice.model, {
    dtype: ledger.voice.dtype,
    device: 'cpu',
    progress_callback: event => {
      if (event.status === 'done' || event.status === 'ready') {
        process.stdout.write(JSON.stringify({ model: event.status, file: event.file }) + '\n');
      }
    },
  });
  const clips = [];
  try {
    for (const cue of ledger.cues) {
      if (path.basename(cue.filename) !== cue.filename || !cue.filename.endsWith('.wav')) {
        throw new Error('Narration output must be a simple WAV filename.');
      }
      const options = { voice: ledger.voice.modelVoice, speed: ledger.voice.speed };
      // Keep punctuation for phrasing while phonemizing words, as Kokoro's
      // English front end does. Correct names before the public tokenizer API;
      // pronunciation hints are never sent through speech as instruction text.
      const normalized = cue.text.replace(/[‘’]/g, "'").replace(/[“”]/g, '"');
      const parts = normalized.split(/(\s*[;:,.!?¡¿—…"«»(){}\[\]]+\s*)/g);
      const originalPhonemes = (await Promise.all(parts.map(async (part, index) =>
        index % 2 ? part : (await phonemize(part, 'en-us')).join(' ')))).join('')
        .replace(/ʲ/g, 'j').replace(/r/g, 'ɹ').replace(/x/g, 'k').replace(/ɬ/g, 'l').trim();
      let phonemes = originalPhonemes;
      for (const correction of ledger.voice.phonemeCorrections ?? []) {
        phonemes = phonemes.replaceAll(correction.from, correction.to);
      }
      const tokens = tts.tokenizer(phonemes, { truncation: false }).input_ids;
      if (tokens.dims.at(-1) > 512) throw new Error(`Utterance exceeds model context: ${cue.narrationId}`);
      const audio = await tts.generate_from_ids(tokens, options);
      if (audio.sampling_rate !== ledger.audioFormat.sampleRate || !audio.audio.length) {
        throw new Error(`Unexpected generated audio: ${cue.narrationId}`);
      }
      const raw = audio.audio;
      let peak = 0;
      for (const sample of raw) {
        if (!Number.isFinite(sample)) throw new Error(`Nonfinite audio: ${cue.narrationId}`);
        peak = Math.max(peak, Math.abs(sample));
      }
      if (!peak) throw new Error(`Silent audio: ${cue.narrationId}`);
      // Preserve an unprocessed float master before PCM conversion and padding.
      const master = Buffer.from(raw.buffer, raw.byteOffset, raw.byteLength);
      fs.writeFileSync(path.join(mastersDirectory, cue.filename.replace('.wav', '.f32le')), master);
      const gain = Math.min(ledger.voice.outputGain, ledger.voice.maximumPeak / peak);
      const leadingFrames = Math.round(ledger.voice.leadingSilenceMs * audio.sampling_rate / 1000);
      const trailingFrames = Math.round(ledger.voice.trailingSilenceMs * audio.sampling_rate / 1000);
      const samples = new Float32Array(leadingFrames + raw.length + trailingFrames);
      for (let i = 0; i < raw.length; i++) samples[leadingFrames + i] = raw[i] * gain;
      const wave = pcmWave(samples, audio.sampling_rate);
      fs.writeFileSync(path.join(outputDirectory, cue.filename), wave);
      const clip = {
        narrationId: cue.narrationId, filename: cue.filename, text: cue.text,
        sampleRate: audio.sampling_rate, generatedFrames: raw.length, originalPhonemes, phonemes,
        leadingFrames, trailingFrames, appliedGain: gain, rawPeak: peak,
        masterSha256: crypto.createHash('sha256').update(master).digest('hex'),
        sha256: crypto.createHash('sha256').update(wave).digest('hex'),
      };
      clips.push(clip);
      process.stdout.write(JSON.stringify({ narrationId: cue.narrationId,
        durationMs: Math.round(samples.length * 1000 / audio.sampling_rate) }) + '\n');
    }
  } finally {
    await tts.model.dispose();
  }
  fs.writeFileSync(path.join(outputDirectory, 'generation.json'), JSON.stringify({
    authoredAt: ledger.authoredAt, voice: ledger.voice, audioFormat: ledger.audioFormat,
    rawMasterEncoding: 'IEEE float32 little-endian, mono, same sample rate as output',
    processing: 'Uniform gain with peak ceiling, PCM16 quantization, no source trimming/resampling/effects; leading and trailing silence added',
    clips,
  }, null, 2) + '\n');
}

main().catch(error => { process.stderr.write(String(error.stack ?? error) + '\n'); process.exitCode = 1; });
