#!/usr/bin/env node
/**
 * Generates the game's sound effects as small WAV files in assets/sounds.
 * Every sound is synthesised here, so there are no third-party audio assets
 * and nothing to license. Change the numbers and run again to retune:
 *
 *   node scripts/make-sounds.mjs
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RATE = 44100;
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'sounds');

// C major pentatonic: any of these notes sound pleasant together, so random
// brick hits add up to a gentle melody instead of noise. One note per brick
// column, low on the left to high on the right, like the bars of a xylophone.
const NOTES = {
  G4: 392.0,
  A4: 440.0,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  G5: 783.99,
  A5: 880.0,
  B5: 987.77,
};
const SCALE = [NOTES.G4, NOTES.A4, NOTES.C5, NOTES.D5, NOTES.E5, NOTES.G5, NOTES.A5];

/** Soft, short and woody, like a marimba: used when a ball taps a brick. */
const MARIMBA = [
  { ratio: 1, level: 1, decay: 0.07 },
  { ratio: 2, level: 0.18, decay: 0.035 },
  { ratio: 4, level: 0.1, decay: 0.02 },
];

/** Brighter and ringing, like a music box: used when a brick breaks. */
const MUSIC_BOX = [
  { ratio: 1, level: 1, decay: 0.2 },
  { ratio: 2, level: 0.3, decay: 0.11 },
  { ratio: 3.01, level: 0.1, decay: 0.07 },
  { ratio: 5.2, level: 0.04, decay: 0.04 },
];

/** Adds one struck note to `buffer`, starting at `at` seconds. */
function strike(buffer, at, frequency, partials, level = 1) {
  const attack = 0.003;
  const start = Math.round(at * RATE);
  for (let i = start; i < buffer.length; i++) {
    const t = (i - start) / RATE;
    let sample = 0;
    for (const partial of partials) {
      sample +=
        partial.level * Math.exp(-t / partial.decay) * Math.sin(2 * Math.PI * frequency * partial.ratio * t);
    }
    buffer[i] += level * Math.min(1, t / attack) * sample;
  }
}

function sound(seconds, build) {
  const buffer = new Float64Array(Math.round(seconds * RATE));
  build(buffer);
  // Fade the last few milliseconds to silence so the end never clicks.
  const fade = Math.round(0.01 * RATE);
  for (let i = 0; i < fade; i++) buffer[buffer.length - 1 - i] *= i / fade;
  let peak = 0;
  for (const sample of buffer) peak = Math.max(peak, Math.abs(sample));
  for (let i = 0; i < buffer.length; i++) buffer[i] *= 0.85 / peak;
  return buffer;
}

/** 16-bit mono PCM WAV. */
function wav(samples) {
  const data = Buffer.alloc(samples.length * 2);
  for (let i = 0; i < samples.length; i++) {
    data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767), i * 2);
  }
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write('WAVEfmt ', 8);
  header.writeUInt32LE(16, 16); // fmt chunk size
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(RATE, 24);
  header.writeUInt32LE(RATE * 2, 28); // bytes per second
  header.writeUInt16LE(2, 32); // bytes per sample frame
  header.writeUInt16LE(16, 34); // bits per sample
  header.write('data', 36);
  header.writeUInt32LE(data.length, 40);
  return Buffer.concat([header, data]);
}

const sounds = {
  buy: sound(0.32, (b) => {
    strike(b, 0, NOTES.E5, MARIMBA);
    strike(b, 0.07, NOTES.A5, MUSIC_BOX, 0.9);
  }),
  coins: sound(0.5, (b) => {
    strike(b, 0, NOTES.B5, MUSIC_BOX, 0.8);
    strike(b, 0.08, NOTES.E5 * 2, MUSIC_BOX);
  }),
  'stage-clear': sound(1, (b) => {
    [NOTES.C5, NOTES.E5, NOTES.G5, NOTES.C5 * 2].forEach((note, i) => {
      strike(b, i * 0.09, note, MUSIC_BOX, 0.8 + 0.07 * i);
    });
  }),
};
SCALE.forEach((note, i) => {
  sounds[`hit-${i}`] = sound(0.28, (b) => strike(b, 0, note, MARIMBA));
  sounds[`chime-${i}`] = sound(0.7, (b) => strike(b, 0, note * 2, MUSIC_BOX));
});

mkdirSync(OUT, { recursive: true });
for (const [name, samples] of Object.entries(sounds)) {
  writeFileSync(join(OUT, `${name}.wav`), wav(samples));
  console.log(`${name}.wav  ${(samples.length / RATE).toFixed(2)}s`);
}
