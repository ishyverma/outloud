/**
 * A small band, made with the Web Audio API. Nothing to download and nothing
 * borrowed: every sound on the site is played by these few instruments. They only
 * need a context, so a test can play them into a file as well.
 */
export interface Out {
  ctx: BaseAudioContext;
  /** Straight to the ears, and into the room. */
  dry: AudioNode;
  room: AudioNode;
}
const rooms = new WeakMap<BaseAudioContext, Out>();
const hiss = new WeakMap<BaseAudioContext, AudioBuffer>();

function noise(ctx: BaseAudioContext) {
  let b = hiss.get(ctx);
  if (!b) {
    b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    hiss.set(ctx, b);
  }
  return b;
}

/** One mixer for each context: a soft ceiling, and a small bright room. */
export function mixer(ctx: BaseAudioContext): Out {
  const old = rooms.get(ctx);
  if (old) return old;
  const top = ctx.createDynamicsCompressor();
  top.threshold.value = -14;
  top.ratio.value = 5;
  top.attack.value = 0.003;
  top.release.value = 0.16;
  const volume = ctx.createGain();
  volume.gain.value = 0.82;
  top.connect(volume).connect(ctx.destination);
  const dry = ctx.createGain();
  dry.connect(top);

  const long = 1.1;
  const wall = ctx.createBuffer(2, ctx.sampleRate * long, ctx.sampleRate);
  for (const c of [0, 1]) {
    const d = wall.getChannelData(c);
    let soft = 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / d.length;
      // Higher sounds die first, as they do off real walls.
      soft += (Math.random() * 2 - 1 - soft) * (0.75 - t * 0.6);
      d[i] = soft * (1 - t) ** 3.4;
    }
  }
  const echo = ctx.createConvolver();
  echo.buffer = wall;
  const wet = ctx.createGain();
  wet.gain.value = 0.3;
  const room = ctx.createGain();
  room.connect(echo).connect(wet).connect(top);
  const out = { ctx, dry, room };
  rooms.set(ctx, out);
  return out;
}

/** Quick in, slow out. */
function shape(o: Out, at: number, loud: number, long: number, attack = 0.003, room = 0.35) {
  const g = o.ctx.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.linearRampToValueAtTime(loud, at + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, at + long);
  g.connect(o.dry);
  if (room) {
    const send = o.ctx.createGain();
    send.gain.value = room;
    g.connect(send).connect(o.room);
  }
  return g;
}
function wave(
  o: Out,
  to: AudioNode,
  type: OscillatorType,
  hz: number,
  at: number,
  long: number,
  detune = 0,
) {
  const w = o.ctx.createOscillator();
  w.type = type;
  w.frequency.setValueAtTime(hz, at);
  w.detune.value = detune;
  w.connect(to);
  w.start(at);
  w.stop(at + long + 0.02);
  return w;
}
function air(o: Out, to: AudioNode, at: number, long: number) {
  const n = o.ctx.createBufferSource();
  n.buffer = noise(o.ctx);
  n.loop = true;
  n.connect(to);
  n.start(at, (at * 7.3) % 1.5);
  n.stop(at + long + 0.02);
}

/** A wooden bar hit with a soft mallet. Round, warm and quick. */
export function mallet(o: Out, hz: number, at: number, loud = 0.3, long = 0.55) {
  wave(o, shape(o, at, loud, long), 'sine', hz, at, long);
  wave(o, shape(o, at, loud * 0.28, long * 0.24), 'sine', hz * 3.93, at, long * 0.24);
  wave(o, shape(o, at, loud * 0.1, 0.045, 0.001, 0), 'sine', hz * 9.2, at, 0.045);
  const band = o.ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = Math.min(6000, hz * 4);
  band.connect(shape(o, at, loud * 0.32, 0.022, 0.001, 0));
  air(o, band, at, 0.022);
}

/** A small glass bell. Bright, and it hangs in the air. */
export function bell(o: Out, hz: number, at: number, loud = 0.14, long = 1.2) {
  for (const [ratio, part, life] of [
    [1, 1, 1],
    [2.005, 0.42, 0.7],
    [3.01, 0.24, 0.45],
    [4.16, 0.13, 0.3],
    [6.24, 0.06, 0.16],
  ] as const) {
    if (hz * ratio > 15_000) continue;
    const g = shape(o, at, loud * part, long * life, 0.002, 0.7);
    wave(o, g, 'sine', hz * ratio, at, long * life, 3);
    if (ratio === 1) wave(o, g, 'sine', hz, at, long, -4);
  }
}

/** A warm low note, to stand on. */
export function bass(o: Out, hz: number, at: number, loud = 0.26, long = 0.5) {
  const low = o.ctx.createBiquadFilter();
  low.type = 'lowpass';
  low.frequency.setValueAtTime(hz * 7, at);
  low.frequency.exponentialRampToValueAtTime(hz * 2, at + long * 0.6);
  low.connect(shape(o, at, loud, long, 0.006, 0.1));
  wave(o, low, 'triangle', hz, at, long);
}

/** A little brass section, for the moments worth standing up for. */
export function brass(o: Out, chord: number[], at: number, loud = 0.16, long = 0.5) {
  const lid = o.ctx.createBiquadFilter();
  lid.type = 'lowpass';
  lid.Q.value = 1.1;
  lid.frequency.setValueAtTime(380, at);
  lid.frequency.linearRampToValueAtTime(2700, at + 0.055);
  lid.frequency.exponentialRampToValueAtTime(900, at + long);
  const g = o.ctx.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.linearRampToValueAtTime(loud, at + 0.03);
  g.gain.setValueAtTime(loud, at + long * 0.55);
  g.gain.exponentialRampToValueAtTime(0.0001, at + long + 0.12);
  lid.connect(g);
  g.connect(o.dry);
  const send = o.ctx.createGain();
  send.gain.value = 0.45;
  g.connect(send).connect(o.room);
  for (const hz of chord)
    for (const d of [-7, 6]) {
      const part = o.ctx.createGain();
      part.gain.value = 0.5 / chord.length;
      part.connect(lid);
      wave(o, part, 'sawtooth', hz, at, long + 0.12, d);
    }
}

/** Something heavy meets the floor. */
export function thump(o: Out, at: number, loud = 0.5, hz = 150) {
  const w = wave(o, shape(o, at, loud, 0.26, 0.002, 0.12), 'sine', hz, at, 0.26);
  w.frequency.exponentialRampToValueAtTime(hz * 0.3, at + 0.13);
  const low = o.ctx.createBiquadFilter();
  low.type = 'lowpass';
  low.frequency.value = 900;
  low.connect(shape(o, at, loud * 0.5, 0.07, 0.001, 0.2));
  air(o, low, at, 0.07);
}

/** A bubble: a tone that slides up, or down, and is gone. */
export function pop(o: Out, from: number, to: number, at: number, loud = 0.2, long = 0.07) {
  const w = wave(o, shape(o, at, loud, long, 0.004, 0.15), 'sine', from, at, long);
  w.frequency.exponentialRampToValueAtTime(to, at + long * 0.8);
}

/** Air rushing past, from one pitch to another. */
export function whoosh(o: Out, from: number, to: number, at: number, long: number, loud = 0.2) {
  const band = o.ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.Q.value = 1.1;
  band.frequency.setValueAtTime(from, at);
  band.frequency.exponentialRampToValueAtTime(to, at + long);
  const g = o.ctx.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.linearRampToValueAtTime(loud, at + long * 0.55);
  g.gain.linearRampToValueAtTime(0.0001, at + long);
  band.connect(g);
  g.connect(o.dry);
  const send = o.ctx.createGain();
  send.gain.value = 0.3;
  g.connect(send).connect(o.room);
  air(o, band, at, long);
}

/** Fire: dozens of tiny snaps, thicker at the start. */
export function crackle(o: Out, at: number, long: number, loud = 0.1, count = 26) {
  const high = o.ctx.createBiquadFilter();
  high.type = 'highpass';
  high.frequency.value = 1900;
  high.connect(o.dry);
  for (let i = 0; i < count; i++) {
    const t = at + (i / count) ** 1.4 * long + Math.random() * 0.02;
    const g = o.ctx.createGain();
    g.gain.setValueAtTime(loud * (0.35 + Math.random() * 0.65), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.012 + Math.random() * 0.02);
    g.connect(high);
    air(o, g, t, 0.034);
  }
}

/** A handful of high bells, thrown. `notes` are the ones that fit the chord. */
export function shimmer(o: Out, notes: number[], at: number, long: number, loud = 0.035, n = 10) {
  for (let i = 0; i < n; i++) {
    const hz = notes[i % notes.length] as number;
    bell(o, hz * (i % 3 === 2 ? 2 : 1), at + (i / n) * long, loud * (1 - (i / n) * 0.5), 0.7);
  }
}

/** Half steps above middle C, as a frequency. */
export const key = (n: number) => 261.63 * 2 ** (n / 12);
