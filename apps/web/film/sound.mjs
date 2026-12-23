import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { AT, FPS, LENGTH, LINES } from './timeline.mjs';

const RATE = 44_100;

async function voice(name) {
  const b = await readFile(path.join(import.meta.dirname, 'voice', `${name}.wav`));
  if (b.readUInt32LE(24) !== RATE) throw new Error(`${name}.wav should be ${RATE} Hz`);
  return Float32Array.from(
    { length: (b.length - 44) / 2 },
    (_, i) => b.readInt16LE(44 + i * 2) / 32_768,
  );
}

/** The voice, a few notes and a quiet tune, all made here. Returns the sound and how loud Pip is on each frame. */
export async function sound() {
  const speech = new Float32Array(LENGTH * RATE);
  for (const [name, at] of LINES) {
    const v = await voice(name);
    const from = Math.round(at * RATE);
    for (let i = 0; i < v.length && from + i < speech.length; i++) speech[from + i] += v[i];
  }
  const level = Array.from({ length: LENGTH * FPS }, (_, f) => {
    const a = Math.floor((f / FPS) * RATE);
    let sum = 0;
    for (let i = a; i < a + 1024 && i < speech.length; i++) sum += speech[i] ** 2;
    return Math.min(1, Math.sqrt(sum / 1024) * 5);
  });

  const extra = new Float32Array(LENGTH * RATE);
  /** One soft mallet note. */
  const note = (hz, at, volume, long = 0.35) => {
    const from = Math.round(at * RATE);
    for (let i = 0; i < long * RATE && from + i < extra.length; i++) {
      const t = i / RATE;
      const fade = Math.min(1, t / 0.004) * Math.exp((-6 * t) / long);
      const wave =
        Math.sin(2 * Math.PI * hz * t) + 0.3 * Math.sin(8 * Math.PI * hz * t) * Math.exp(-40 * t);
      extra[from + i] += wave * fade * volume;
    }
  };
  const chime = (list, at, volume = 0.16) => {
    for (const [i, hz] of list.entries()) note(hz, at + i * 0.08, volume, 0.4);
  };
  chime([392, 523, 659, 784, 1047], AT.loud - 0.02, 0.17);
  note(330, AT.rival, 0.13);
  chime([660, 880], AT.pick, 0.2);
  note(523, AT.say, 0.12);
  chime([523, 659, 784], AT.reply - 0.12, 0.13);
  chime([523, 659, 784, 1047], AT.end + 0.25, 0.17);
  // The tune: four chords, from the moment it gets loud until the last word.
  const chords = [
    [262, 330, 392],
    [220, 262, 330],
    [175, 220, 262],
    [196, 247, 294],
  ];
  const beat = 0.25;
  for (let n = 0; AT.loud + 0.5 + n * beat < LENGTH - 0.8; n++) {
    const chord = chords[Math.floor(n / 8) % 4];
    const at = AT.loud + 0.5 + n * beat;
    note(chord[[0, 1, 2, 1, 2, 1, 0, 2][n % 8]] * 2, at, 0.035, 0.3);
    if (n % 4 === 0) note(chord[0] / 2, at, 0.1, 0.5);
  }
  const out = Buffer.alloc(44 + speech.length * 2);
  out.write('RIFF', 0);
  out.writeUInt32LE(36 + speech.length * 2, 4);
  out.write('WAVEfmt ', 8);
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20);
  out.writeUInt16LE(1, 22);
  out.writeUInt32LE(RATE, 24);
  out.writeUInt32LE(RATE * 2, 28);
  out.writeUInt16LE(2, 32);
  out.writeUInt16LE(16, 34);
  out.write('data', 36);
  out.writeUInt32LE(speech.length * 2, 40);
  for (let i = 0; i < speech.length; i++) {
    // The tune steps back while Pip talks.
    const duck = 1 - 0.45 * (level[Math.floor((i / RATE) * FPS)] ?? 0);
    const end = Math.min(1, (speech.length - i) / (RATE * 0.5));
    out.writeInt16LE(
      Math.round(Math.tanh((speech[i] * 1.5 + extra[i] * duck) * end) * 32_000),
      44 + i * 2,
    );
  }
  return { wav: out, level };
}

const stamp = (s) => `00:00:${s.toFixed(3).padStart(6, '0')}`;
export const captions = async () => {
  const cues = await Promise.all(
    LINES.map(async ([name, at, words]) => {
      const long = (await voice(name)).length / RATE;
      return `${stamp(at)} --> ${stamp(Math.min(LENGTH, at + long + 0.3))}\n${words}`;
    }),
  );
  return `WEBVTT\n\n${cues.join('\n\n')}\n`;
};
