/* Original piano-and-strings score; FluidSynth/SoundFont are authoring-only. */
/* global __dirname */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { Buffer } = require('node:buffer');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '../..');
const work = path.join(root, '.artifacts/instrumental');
const destination = path.join(root, 'assets/audio/music');
const renderer = process.env.MOONLIT_FLUIDSYNTH || path.join(work,
  'tools/fluidsynth/fluidsynth-v2.6.1-win10-x64-cpp11/bin/fluidsynth.exe');
const soundfont = process.env.MOONLIT_SOUNDFONT || path.join(work, 'tools/GeneralUser-GS.sf2');
const sampleRate = 44100;
const bpm = 64;
const duration = 90;
const frameCount = sampleRate * duration;
const ppq = 960;
const basename = 'a-little-light-at-home-instrumental';
fs.mkdirSync(work, { recursive: true });
fs.mkdirSync(destination, { recursive: true });
if (!fs.existsSync(renderer) || !fs.existsSync(soundfont)) {
  throw new Error('Provide authoring-only FluidSynth and GeneralUser GS; see docs/audio/name-home-music.md');
}

// 24 bars, 4/4: warm D major shaded by B minor, with open ninths and suspensions.
const harmony = [
  ['D3','F#3','A3','E4'], ['C#3','E3','A3','B3'], ['B2','D3','F#3','A3'], ['F#2','A3','C#4','E4'],
  ['G2','B3','D4','A3'], ['F#2','A3','D4','E4'], ['E3','G3','B3','F#4'], ['A2','B3','D4','E4'],
  ['D3','F#3','A3','E4'], ['C#3','E3','A3','B3'], ['B2','D3','F#3','A3'], ['F#2','A3','C#4','E4'],
  ['G2','B3','D4','A3'], ['F#2','A3','D4','E4'], ['E3','G3','B3','F#4'], ['A2','B3','C#4','E4'],
  ['G2','B3','D4','F#4'], ['F#2','A3','D4','E4'], ['C#3','E3','A3','B3'], ['B2','D3','F#3','A3'],
  ['E3','G3','B3','F#4'], ['G2','B3','D4','A3'], ['A2','B3','D4','E4'], ['A2','B3','C#4','E4'],
];
const tune = [
  [[.5,'F#4'],[2,'E4'],[2.75,'A4']], [[.5,'E4'],[2.75,'C#4']],
  [[.5,'D4'],[2,'F#4'],[3.25,'A4']], [[.5,'G#4'],[2,'F#4']],
  [[.5,'B4'],[2,'A4'],[3.25,'F#4']], [[.5,'E4'],[2.75,'D4']],
  [[.5,'E4'],[2,'G4'],[2.75,'F#4']], [[.5,'E4'],[2.75,'C#4']],
  [[.5,'F#4'],[2,'E4'],[2.75,'A4']], [[.5,'B4'],[2,'A4'],[3.25,'E4']],
  [[.5,'F#4'],[2,'D4']], [[.5,'C#4'],[2,'E4'],[3.25,'F#4']],
  [[.5,'G4'],[2,'F#4'],[2.75,'D4']], [[.5,'E4'],[2,'F#4']],
  [[.5,'G4'],[2,'B4'],[3.25,'A4']], [[.5,'E4']],
  [[.5,'B4'],[2,'A4'],[3.25,'D5']], [[.5,'A4'],[2.75,'F#4']],
  [[.5,'E4'],[2,'F#4'],[3.25,'A4']], [[.5,'F#4'],[2,'D4']],
  [[.5,'G4'],[2,'F#4'],[2.75,'E4']], [[.5,'D4'],[2.75,'B3']],
  [[.5,'D4'],[2,'E4'],[3.25,'F#4']], [[.5,'E4'],[2.75,'C#4']],
];
const notes = [];
function pitch(name) {
  const [, letter, sharp, octave] = /^([A-G])(#?)(\d)$/.exec(name);
  return (Number(octave) + 1) * 12 + {C:0,D:2,E:4,F:5,G:7,A:9,B:11}[letter] + (sharp ? 1 : 0);
}
function note(part, bar, beat, key, length, velocity) {
  notes.push({ part, beat: bar * 4 + beat, pitch: typeof key === 'string' ? pitch(key) : key,
    length, velocity: Math.round(velocity) });
}
for (let bar = 0; bar < harmony.length; bar++) {
  const chord = harmony[bar];
  const dynamic = 1 + .05 * Math.sin(bar * .67);
  note('piano', bar, .015, chord[0], 2.75, 45 * dynamic);
  // Relaxed broken chords, with felt-like low velocities and human spacing.
  [.13, 1.12, 2.15, 3.13].forEach((beat, voice) => {
    note('piano', bar, beat, chord[[1,2,3,2][voice]], 1.6,
      [36,33,35,30][voice] * dynamic);
  });
  tune[bar].forEach(([beat, key], i) => {
    const next = tune[bar][i+1]?.[0] ?? 4.25;
    note('piano', bar, beat + .028 + .009*Math.sin(bar+i), key,
      Math.min(2.1, next-beat+.25), (60-i*3)*dynamic);
  });
  // Mid-register bowed ensemble. Common tones are tied below to avoid pumping.
  for (const key of chord.slice(1, 4)) note('strings', bar, 0, key, 4, 34 + 3*Math.sin(bar*.42));
}
// Tie string notes across adjacent bars, preserving a single sustained bow.
const strings = notes.filter(n => n.part === 'strings').sort((a,b)=>a.beat-b.beat);
const tied = [];
for (const event of strings) {
  const previous = tied.findLast(n => n.pitch === event.pitch && n.beat+n.length === event.beat);
  if (previous) previous.length += event.length;
  else tied.push({...event});
}
const score = [...notes.filter(n=>n.part==='piano'), ...tied];

function variable(value) {
  const out = [value & 127];
  while ((value = Math.floor(value / 128))) out.unshift((value & 127) | 128);
  return out;
}
function writeMidi(part) {
  const events = [];
  const add = (tick, bytes, priority=1) => events.push({tick:Math.round(tick),bytes,priority});
  const microseconds = Math.round(60000000 / bpm);
  add(0,[255,81,3,(microseconds>>16)&255,(microseconds>>8)&255,microseconds&255],0);
  add(0,[255,88,4,4,2,24,8],0);
  add(0,[192,part==='piano'?0:48],0); // GM Acoustic Grand / String Ensemble 1.
  add(0,[176,7,100],0); add(0,[176,10,part==='piano'?58:72],0);
  add(0,[176,91,0],0); add(0,[176,93,0],0);
  for (const event of score.filter(n=>n.part===part)) {
    add(event.beat*ppq,[144,event.pitch,event.velocity]);
    add((event.beat+event.length)*ppq,[128,event.pitch,0],0);
  }
  // Real release/reverb tail, folded back onto the cyclic timeline after rendering.
  add((96+12)*ppq,[255,47,0],2);
  events.sort((a,b)=>a.tick-b.tick||a.priority-b.priority);
  let cursor=0;const body=[];
  for (const event of events) {body.push(...variable(event.tick-cursor),...event.bytes);cursor=event.tick;}
  const header=Buffer.from([77,84,104,100,0,0,0,6,0,0,0,1,ppq>>8,ppq&255]);
  const prefix=Buffer.alloc(8);prefix.write('MTrk');prefix.writeUInt32BE(body.length,4);
  const filename=path.join(work,`${part}.mid`);
  fs.writeFileSync(filename,Buffer.concat([header,prefix,Buffer.from(body)]));
  return filename;
}
function readFloatWave(filename) {
  const b=fs.readFileSync(filename);let fmt;let data;
  for(let offset=12;offset+8<=b.length;) {
    const id=b.toString('ascii',offset,offset+4), size=b.readUInt32LE(offset+4);
    if(id==='fmt ')fmt={code:b.readUInt16LE(offset+8),channels:b.readUInt16LE(offset+10),rate:b.readUInt32LE(offset+12),bits:b.readUInt16LE(offset+22)};
    if(id==='data')data=b.subarray(offset+8,offset+8+size);
    offset+=8+size+(size%2);
  }
  if(!fmt||fmt.code!==3||fmt.channels!==2||fmt.bits!==32||fmt.rate!==sampleRate||!data)throw Error('Expected float stereo WAVE');
  const channels=[new Float64Array(frameCount),new Float64Array(frameCount)];
  // Summing the actual rendered tail creates a periodic instrumental bed.
  for(let i=0;i<data.length/8;i++)for(let c=0;c<2;c++)channels[c][i%frameCount]+=data.readFloatLE(i*8+c*4);
  return channels;
}
function render(part) {
  const midi=writeMidi(part), file=path.join(work,`master-${part}.wav`);
  execFileSync(renderer,['-ni','-r',String(sampleRate),'-C','0','-R','1','-g','0.5',
    '-o','synth.reverb.room-size=0.68','-o','synth.reverb.damp=0.65',
    '-o','synth.reverb.width=0.85','-o','synth.reverb.level=0.22',
    '-T','wav','-O','float','-F',file,soundfont,midi],{stdio:'pipe',windowsHide:true,timeout:120000});
  return readFloatWave(file);
}
console.log('Rendering sampled acoustic piano and bowed strings...');
const piano=render('piano'), ensemble=render('strings');
const mix=[new Float64Array(frameCount),new Float64Array(frameCount)];
let peak=0;
for(let c=0;c<2;c++)for(let i=0;i<frameCount;i++) {
  mix[c][i]=piano[c][i]+ensemble[c][i]*.55;
  peak=Math.max(peak,Math.abs(mix[c][i]));
}
const gain=10**(-8/20)/peak;
function writeWave(filename, channels, multiplier=1, preview=false) {
  const b=Buffer.alloc(44+frameCount*4);
  b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVE',8);b.write('fmt ',12);
  b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(2,22);
  b.writeUInt32LE(sampleRate,24);b.writeUInt32LE(sampleRate*4,28);b.writeUInt16LE(4,32);
  b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(frameCount*4,40);
  for(let i=0;i<frameCount;i++) {
    const time=i/sampleRate;
    const envelope=preview?Math.sin(Math.min(1,time/1.2)*Math.PI/2)**2*Math.sin(Math.min(1,(duration-time)/4)*Math.PI/2)**2:1;
    for(let c=0;c<2;c++) {
      const value=channels[c][i]*gain*multiplier*envelope;
      if(!Number.isFinite(value)||Math.abs(value)>=1)throw Error('Invalid or clipped sample');
      b.writeInt16LE(Math.round(value*32767),44+i*4+c*2);
    }
  }
  fs.writeFileSync(filename,b);
  return {path:path.relative(root,filename).replaceAll('\\','/'),fileBytes:b.length,
    sha256:crypto.createHash('sha256').update(b).digest('hex')};
}
const files=[writeWave(path.join(destination,`${basename}-loop.wav`),mix),
  writeWave(path.join(work,`${basename}-preview.wav`),mix,1,true),
  writeWave(path.join(work,`${basename}-piano.wav`),piano),
  writeWave(path.join(work,`${basename}-strings.wav`),ensemble,.55)];
fs.writeFileSync(path.join(work,'score.json'),JSON.stringify({title:'A Little Light at Home — Instrumental',bpm,meter:'4/4',bars:24,durationSeconds:duration,notes:score},null,2)+'\n');
const record={assetId:'shared.name-home.instrumental',title:'A Little Light at Home — Instrumental',
  productionDate:'2026-10-22',category:'music',storyId:null,sceneId:null,
  readiness:'rendered instrumental draft; decoded inspection pending; listening/native acceptance unverified',
  source:'tools/audio/compose-instrumental.cjs',composition:{bpm,meter:'4/4',bars:24,durationSeconds:duration},
  instrumentation:['sampled acoustic grand piano','restrained bowed string ensemble'],
  provenance:{renderer:'FluidSynth 2.6.1',rendererLicense:'LGPL-2.1-or-later (authoring tool, not shipped)',
    soundfont:'GeneralUser GS 2.0.3',soundfontSha256:crypto.createHash('sha256').update(fs.readFileSync(soundfont)).digest('hex'),
    soundfontLicense:'GeneralUser GS License 2.0 permits commercial music recordings; author discloses incomplete historical sample provenance',
    licenseUrl:'https://github.com/mrbumpy409/GeneralUser-GS/blob/main/documentation/LICENSE.txt',
    reference:'https://www.youtube.com/watch?v=9mJImkJh7m0',referenceUse:'title/context only; not auditioned, sampled, or transcribed'},
  loop:{startSample:0,endSampleExclusive:frameCount,sampleRateHz:sampleRate,construction:'rendered release and room tails folded onto the 90-second timeline'},
  files,verification:{listening:'unverified',nativePlayback:'unverified'}};
fs.writeFileSync(path.join(destination,'instrumental-production.json'),JSON.stringify(record,null,2)+'\n');
console.log(JSON.stringify({durationSeconds:duration,gain,files},null,2));
