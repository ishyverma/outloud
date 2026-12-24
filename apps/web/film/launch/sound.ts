import {
  bass,
  bell,
  brass,
  crackle,
  key,
  mallet,
  mixer,
  type Out,
  pop,
  shimmer,
  thump,
  whoosh,
} from '../../lib/sound/kit';
import { SCORE } from '../../lib/sound/score';
import { AT, LENGTH } from './timeline.mjs';

const RATE = 44_100;
const BEAT = 0.5;

/** A short breath of noise, for the offbeat and the clap. */
function tick(o: Out, at: number, loud: number, long: number, hz: number) {
  const { ctx } = o;
  const b = ctx.createBuffer(1, RATE * long, RATE);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 5;
  const from = ctx.createBufferSource();
  from.buffer = b;
  const high = ctx.createBiquadFilter();
  high.type = hz > 5000 ? 'highpass' : 'bandpass';
  high.frequency.value = hz;
  const g = ctx.createGain();
  g.gain.value = loud;
  from.connect(high).connect(g).connect(o.dry);
  from.start(at);
}

/** Four chords, over and over: C, G, A minor, F. */
const CHORDS = [
  [0, 4, 7, 12],
  [-5, 2, 7, 11],
  [-3, 4, 9, 12],
  [-7, 0, 5, 9],
];
const TUNE = [
  [16, 19, 24, 19, 21, 19, 16, 12],
  [14, 19, 23, 19, 21, 19, 14, 11],
  [16, 21, 24, 21, 19, 16, 12, 16],
  [17, 21, 24, 21, 19, 17, 16, 14],
];

/** One bar of the tune. Drums and lead come and go, so no world sounds like the last. */
function bar(o: Out, at: number, n: number, { drums = 1, lead = true, low = true, loud = 1 } = {}) {
  const chord = CHORDS[n % 4] as number[];
  const tune = TUNE[n % 4] as number[];
  const root = key((chord[0] as number) - 24);
  if (low)
    for (const [beat, v] of [
      [0, 0.26],
      [1.5, 0.18],
      [2, 0.22],
      [3.5, 0.16],
    ] as const)
      bass(o, root, at + beat * BEAT, v * loud, 0.26);
  for (const i of [1, 3, 5, 7])
    for (const c of chord.slice(1)) mallet(o, key(c), at + (i * BEAT) / 2, 0.034 * loud, 0.16);
  if (lead)
    tune.forEach((c, i) => {
      mallet(o, key(c), at + (i * BEAT) / 2, (i % 2 ? 0.055 : 0.08) * loud, 0.32);
    });
  for (let b = 0; b < 4 && drums > 0; b++) {
    thump(o, at + b * BEAT, (b % 2 ? 0.17 : 0.3) * loud * drums, 125);
    tick(o, at + (b + 0.5) * BEAT, 0.055 * loud * drums, 0.05, 7500);
    if (b % 2) tick(o, at + b * BEAT, 0.19 * loud * drums, 0.14, 1700);
  }
}
/** Long soft notes, for a moment that holds its breath. */
function pad(o: Out, chord: number[], at: number, long: number, loud = 0.05) {
  for (const n of chord) for (const d of [0, 12]) bell(o, key(n + d), at, loud, long);
}

/** The whole soundtrack without the voice. `quiet` says how far to step back for it. */
export async function play(quiet: number[]) {
  const ctx = new OfflineAudioContext(2, LENGTH * RATE, RATE);
  const o = mixer(ctx);
  const under = ctx.createGain();
  under.connect(o.dry);
  quiet.forEach((l, i) => {
    if (i % 3 === 0) under.gain.linearRampToValueAtTime(1.75 - 0.85 * l, i / 60);
  });
  const band: Out = { ctx, dry: under, room: o.room };
  const hop = (at: number, note: number, loud = 0.3) => {
    pop(o, 300 + note * 14, 620 + note * 26, at - 0.34, 0.12, 0.07);
    thump(o, at, 0.3, 170);
    mallet(o, key(note), at, loud, 0.45);
  };

  // Night. A clock, boards piling up, and then all of them at once.
  pad(o, [-12, -5, 0], 0.05, 3.2, 0.035);
  for (let t = 0.25; t < AT.look; t += 0.5) mallet(o, key(t % 1 > 0.4 ? -5 : -8), t, 0.07, 0.09);
  for (let i = 0; i < 7; i++) thump(o, 1.45 + i * 0.13, 0.34, 150 - i * 6);
  whoosh(o, 900, 130, AT.fall, 0.75, 0.3);
  for (let i = 0; i < 9; i++) mallet(o, key(-2 - i), AT.fall + 0.05 + i * 0.05, 0.1, 0.1);
  // Everything slows down while Pip breathes in.
  whoosh(o, 160, 2600, AT.slow + 0.05, AT.shout - AT.slow - 0.08, 0.24);
  for (let i = 0; i < 4; i++) thump(o, AT.slow + 0.08 + i * 0.18, 0.2 + i * 0.05, 60);

  // The shout.
  thump(o, AT.shout, 0.95, 190);
  whoosh(o, 300, 6500, AT.shout - 0.02, 0.75, 0.4);
  brass(o, [0, 7, 12, 16, 19].map(key), AT.shout, 0.36, 0.75);
  bass(o, key(-24), AT.shout, 0.42, 0.9);
  bell(o, key(36), AT.shout + 0.02, 0.14, 1.8);
  shimmer(o, [24, 28, 31, 36].map(key), AT.shout + 0.1, 0.9, 0.045, 16);
  for (let i = 0; i < 7; i++) pop(o, 340 + i * 60, 760 + i * 90, 4.15 + i * 0.09, 0.13, 0.06);

  // The tune: from the first hop until Pip gets stuck.
  bar(band, 4, 3, { drums: 0.4, lead: false });
  for (let n = 0; n < 10; n++) {
    const at = 5 + n * 2;
    bar(band, at, n, { drums: at < 6 ? 0.7 : 1 });
  }
  (AT.hops as number[]).slice(0, -1).forEach((t, i) => {
    hop(t, [12, 14, 16, 19, 21, 24][i] as number);
    bell(o, key(([24, 26, 28, 31, 33, 36] as const)[i] as number), t + 0.03, 0.075, 0.8);
  });
  // The springboard.
  const last = (AT.hops as number[]).at(-1) as number;
  thump(o, last, 0.5, 120);
  pop(o, 120, 1300, last + 0.14, 0.4, 0.3);
  whoosh(o, 300, 4600, last + 0.14, 0.62, 0.32);

  // Up goes the stack.
  thump(o, AT.stack, 0.5, 140);
  mallet(o, key(12), AT.stack, 0.26, 0.4);
  (AT.push as number[]).forEach((t, i) => {
    whoosh(o, 700, 2400, t - 0.2, 0.2, 0.16);
    thump(o, t, 0.34, 210);
    mallet(o, key([0, 4, 7, 12][i] as number), t, 0.34, 0.4);
    mallet(o, key([12, 16, 19, 24][i] as number), t + 0.14, 0.24, 0.35);
  });
  // And out come the blocks, last in, first out.
  (AT.pop as number[]).forEach((t, i) => {
    pop(o, 900 - i * 90, 260, t, 0.42, 0.1);
    whoosh(o, 2600, 600, t, 0.22, 0.16);
    mallet(o, key([24, 19, 16, 12][i] as number), t, 0.32, 0.3);
  });
  pop(o, 160, 1500, AT.flip, 0.38, 0.3);
  whoosh(o, 300, 4600, AT.flip, 0.55, 0.3);

  // Half, and half again. Each throw-away runs down the keys.
  (AT.halve as number[]).forEach((t, i) => {
    thump(o, t, 0.46, 160);
    mallet(o, key([7, 12, 16][i] as number), t, 0.34, 0.5);
    const n = [7, 4, 1][i] as number;
    for (let k = 0; k < n; k++) mallet(o, key(19 - k * 2 + i * 3), t + 0.14 + k * 0.05, 0.12, 0.1);
    whoosh(o, 1500, 240, t + 0.14, 0.4, 0.13);
  });
  thump(o, AT.found, 0.5, 170);
  SCORE.right(o, AT.found, 5);
  brass(o, [0, 4, 7, 12].map(key), AT.found, 0.22, 0.4);
  whoosh(o, 400, 5200, 16.08, 0.55, 0.3);

  // Two sets of feet.
  [17.05, 17.55, 18, 18.4, 18.8].forEach((t, i) => {
    hop(t, [12, 14, 16, 19, 21][i] as number, 0.26);
  });
  [16.95, 17.4, 17.85].forEach((t, i) => {
    thump(o, t, 0.2, 130);
    mallet(o, key([5, 7, 9][i] as number), t, 0.16, 0.3);
  });
  SCORE.wrong(o, 18.3);
  thump(o, 19.25, 0.62, 170);
  brass(o, [0, 7, 12, 16].map(key), 19.25, 0.3, 0.45);
  for (const t of [19.25, 19.32]) tick(o, t, 0.3, 0.25, 1400);
  shimmer(o, [24, 28, 31, 36].map(key), 19.35, 0.7, 0.04, 12);
  thump(o, 19.75, 0.3, 150);
  whoosh(o, 3800, 260, 20.1, 0.55, 0.26);

  // The phone comes down like a lift.
  whoosh(o, 2400, 200, 20.6, 0.62, 0.22);
  thump(o, AT.land, 0.85, 130);
  brass(o, [-5, 2, 7, 11].map(key), AT.land, 0.2, 0.3);
  hop(22.05, 12, 0.2);
  for (let t = 22, i = 0; t < 23.1; t += 0.048 + ((i * 7) % 4) * 0.012, i++)
    tick(o, t, 0.08 + ((i * 5) % 3) * 0.02, 0.018, 2600 + ((i * 3) % 5) * 240);
  SCORE.press(o, AT.submit);
  SCORE.combo(o, AT.accepted - 0.32);
  bell(o, key(31), AT.accepted, 0.16, 1.3);
  shimmer(o, [24, 28, 31, 36].map(key), AT.accepted + 0.05, 0.7, 0.04, 12);
  whoosh(o, 400, 5200, 24.85, 0.5, 0.28);

  // Stuck. The drums leave, and the knot hums.
  pad(o, [-3, 4, 9], 25.3, 2.2, 0.05);
  for (let i = 0; i < 9; i++)
    mallet(o, key([1, 6, 3, 8, 2, 7, 4, 9, 5][i] as number), 25.45 + i * 0.13, 0.1, 0.16);
  for (let i = 0; i < 6; i++) pop(o, 420 + i * 40, 560 + i * 60, AT.say + i * 0.13, 0.08, 0.06);
  [0, 4, 7, 9, 12, 16, 19, 24].forEach((n, i) => {
    mallet(o, key(n), AT.untangle + i * 0.075, 0.2, 0.4);
  });
  for (const i of [0, 1, 2]) SCORE.flip(o, 27.36 + i * 0.16);
  whoosh(o, 500, 2600, AT.ring - 0.35, 0.4, 0.16);
  bell(o, key(24), AT.ring + 0.1, 0.18, 2);
  brass(o, [0, 4, 7, 12].map(key), AT.ring + 0.1, 0.2, 0.7);
  whoosh(o, 220, 4200, AT.light - 0.3, 0.85, 0.3);
  crackle(o, AT.light + 0.1, 0.9, 0.09, 30);

  // Seven days, faster and higher, over a rolling drum.
  bass(o, key(-24), AT.streak, 0.3, 0.6);
  crackle(o, 29.6, 2.9, 0.055, 70);
  [30, 30.25, 30.5, 30.75, 31, 31.25, 31.5].forEach((t, i) => {
    thump(o, t, 0.24 + i * 0.05, 150);
    mallet(o, key([12, 14, 16, 17, 19, 21, 24][i] as number), t, 0.32, 0.35);
    bell(o, key([24, 26, 28, 29, 31, 33, 36][i] as number), t, 0.06 + i * 0.012, 0.7);
    tick(o, t + 0.125, 0.05 + i * 0.012, 0.05, 7000);
    whoosh(o, 380, 1500 + i * 200, t, 0.2, 0.07);
  });
  brass(o, [0, 7, 12, 16, 19].map(key), 31.5, 0.3, 0.8);
  bass(o, key(-24), 31.5, 0.36, 0.9);
  shimmer(o, [24, 28, 31, 36].map(key), 31.55, 0.8, 0.04, 12);
  whoosh(o, 300, 4600, 32.5, 0.4, 0.26);

  // A chest falls out of the sky, and something inside wants out.
  thump(o, AT.chest, 0.95, 110);
  tick(o, AT.chest, 0.3, 0.2, 900);
  SCORE.rattle(o, AT.chest + 0.4);
  SCORE.rattle(o, AT.chest + 0.68);
  whoosh(o, 200, 3000, AT.open - 0.4, 0.4, 0.18);
  SCORE.chest(o, AT.open - 0.1);
  thump(o, AT.open, 0.7, 180);
  brass(o, [5, 9, 12, 17].map(key), AT.open, 0.32, 0.5);
  brass(o, [7, 11, 14, 19].map(key), AT.open + 0.75, 0.28, 0.45);
  bar(band, AT.open, 3, { loud: 1.05 });
  hop(AT.open + 0.95, 19, 0.24);
  // Everything runs backwards into one point.
  whoosh(o, 180, 7000, AT.gather + 0.05, 0.9, 0.42);
  for (let i = 0; i < 12; i++)
    mallet(o, key(i * 2), AT.gather + 0.1 + i * 0.062, 0.05 + i * 0.012, 0.14);

  // The name: one note for each letter.
  thump(o, AT.logo, 0.9, 150);
  bell(o, key(24), AT.logo, 0.16, 1.4);
  [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => {
    pop(o, 380 + i * 60, 700 + i * 90, AT.logo + 0.47 + i * 0.055, 0.14, 0.05);
    mallet(o, key(n), AT.logo + 0.47 + i * 0.055, 0.28, 0.5);
  });
  const home = AT.logo + 0.95;
  brass(o, [0, 7, 12, 16, 19].map(key), home, 0.3, 0.9);
  bass(o, key(-24), home, 0.38, 1);
  shimmer(o, [24, 28, 31, 36].map(key), home + 0.1, 0.9, 0.04, 14);
  SCORE.open(o, AT.link);
  thump(o, AT.link, 0.3, 200);
  bar(band, 38, 3, { drums: 0.7, lead: false, loud: 0.8 });
  pop(o, 900, 300, 38.7, 0.14, 0.35);
  thump(o, 39.1, 0.4, 190);
  mallet(o, key(12), 39.1, 0.3, 0.4);
  // Goodbye, in three notes.
  mallet(o, key(19), 40, 0.3, 0.4);
  mallet(o, key(23), 40.17, 0.28, 0.4);
  mallet(o, key(24), 40.34, 0.34, 1);
  bell(o, key(36), 40.34, 0.12, 1.2);
  bass(o, key(-12), 40.34, 0.24, 0.7);

  const heard = await ctx.startRendering();
  const [l, r] = [heard.getChannelData(0), heard.getChannelData(1)];
  const both = new Int16Array(l.length * 2);
  for (let i = 0; i < l.length; i++) {
    both[i * 2] = Math.max(-1, Math.min(1, l[i] as number)) * 32_767;
    both[i * 2 + 1] = Math.max(-1, Math.min(1, r[i] as number)) * 32_767;
  }
  let text = '';
  const bytes = new Uint8Array(both.buffer);
  for (let i = 0; i < bytes.length; i += 32_768)
    text += String.fromCharCode(...bytes.subarray(i, i + 32_768));
  return btoa(text);
}
Object.assign(window, { play });
