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
import { AT, LENGTH, LEVELS } from './timeline.mjs';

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

/** One bar of the tune. `drums` and `lead` come and go so that no level sounds like the last. */
function bar(o: Out, at: number, n: number, { drums = true, lead = true, loud = 1 } = {}) {
  const chord = CHORDS[n % 4] as number[];
  const tune = TUNE[n % 4] as number[];
  const root = key((chord[0] as number) - 24);
  for (const [beat, v] of [
    [0, 0.24],
    [1.5, 0.17],
    [2, 0.2],
    [3.5, 0.15],
  ] as const)
    bass(o, root, at + beat * BEAT, v * loud, 0.26);
  for (const i of [1, 3, 5, 7])
    for (const c of chord.slice(1)) mallet(o, key(c), at + (i * BEAT) / 2, 0.032 * loud, 0.16);
  if (lead)
    tune.forEach((c, i) => {
      mallet(o, key(c), at + (i * BEAT) / 2, (i % 2 ? 0.06 : 0.085) * loud, 0.32);
    });
  if (!drums) return;
  for (let b = 0; b < 4; b++) {
    thump(o, at + b * BEAT, (b % 2 ? 0.16 : 0.27) * loud, 125);
    tick(o, at + (b + 0.5) * BEAT, 0.05 * loud, 0.05, 7500);
    if (b % 2) tick(o, at + b * BEAT, 0.17 * loud, 0.14, 1700);
  }
}

/** The whole soundtrack without the voice. `quiet` says how far to step back for it, frame by frame. */
export async function play(quiet: number[]) {
  const ctx = new OfflineAudioContext(2, LENGTH * RATE, RATE);
  const o = mixer(ctx);
  // The tune has its own volume, so it can step back while Pip talks.
  const under = ctx.createGain();
  under.connect(o.dry);
  quiet.forEach((l, i) => {
    if (i % 3 === 0) under.gain.linearRampToValueAtTime(1.8 - 0.95 * l, i / 60);
  });
  const band: Out = { ctx, dry: under, room: o.room };

  // A clock, and nothing else.
  for (let t = 0.5; t < AT.wake - 0.2; t += BEAT) mallet(o, key(t % 1 ? -5 : -8), t, 0.1, 0.09);
  SCORE.slip(o, AT.wake - 0.12);
  whoosh(o, 900, 160, AT.wake + 0.05, 0.6, 0.16);
  for (let i = 0; i < 7; i++) thump(o, AT.wake + 0.45 + i * 0.09, 0.2 - i * 0.02, 210 - i * 14);
  SCORE.start(o, AT.play - 0.3);
  crackle(o, AT.play - 0.02, 0.1, 0.03, 3);

  const from = (id: string) => LEVELS.find((l) => l.id === id)?.from ?? 0;
  // Drums rest while someone thinks out loud, and everything rests for the flame.
  for (let n = 0; AT.play + n * 2 < from('streak') - 1; n++) {
    const at = AT.play + n * 2;
    const talking = at >= from('talk') && at < from('interview');
    bar(band, at, n, { drums: !talking, lead: !talking, loud: talking ? 0.7 : 1 });
  }
  bar(band, from('chest'), 0, { lead: false });
  bar(band, from('chest') + 2, 3);
  bar(band, from('table'), 1);
  brass(band, [-5, 2, 7, 11].map(key), 41, 0.1, 0.7);
  whoosh(o, 300, 5200, 41, 0.98, 0.16);
  bar(band, 44.5, 0);
  bass(o, key(-24), 46.5, 0.3, 1.2);
  brass(o, [0, 4, 7, 12, 16].map(key), 46.5, 0.16, 0.7);
  mallet(o, key(24), 46.5, 0.3, 1.2);
  bell(o, key(36), 46.5, 0.1, 1.4);

  // Between levels: a page turning, then the bar fills by one.
  for (const [i, l] of LEVELS.entries()) {
    if (i) whoosh(o, 500, 2600, l.from - 0.12, 0.3, 0.11);
    if (l.id === 'streak') continue;
    SCORE.notch(o, l.to - 0.35, i * 0.75);
    bell(o, key(24 + i * 1.5), l.to - 0.3, 0.05, 0.6);
  }
  // The path: a pop for each stop that goes by.
  for (let i = 0; i < 6; i++) pop(o, 420 + i * 45, 700 + i * 60, 4.75 + i * 0.4, 0.1, 0.05);
  // Seven games, seven right answers, one step higher each time.
  [8.6, 9.5, 10.6, 11.5, 12.6, 13.3, 13.75].forEach((t, i) => {
    SCORE.right(o, t, i + 1);
  });
  SCORE.tap(o, AT.rival);
  mallet(o, key(3), AT.rival, 0.2, 0.2);
  SCORE.right(o, AT.pick, 3);
  // Typing, then the verdict.
  for (let t = 18.2, i = 0; t < 20.15; t += 0.055 + ((i * 7) % 4) * 0.012, i++)
    tick(o, t, 0.05 + ((i * 5) % 3) * 0.014, 0.018, 2600 + ((i * 3) % 5) * 240);
  SCORE.press(o, 20.3);
  SCORE.combo(o, AT.accepted - 0.1);
  SCORE.open(o, AT.say - 0.02);
  SCORE.right(o, AT.reply - 0.12, 2);
  for (const [i, n] of [4, 3, 4, 2].entries())
    for (let k = 0; k < n; k++) SCORE.notch(o, from('interview') + 1.22 + i * 0.14 + k * 0.07, k);
  SCORE.streak(o, from('streak'), 0);
  for (const [i, t] of [35.35, 35.6, 35.85].entries()) SCORE.notch(o, t, i * 2 + 2);
  SCORE.rattle(o, 36.45);
  SCORE.chest(o, AT.open);
  [0.95, 1.35, 1.75, 2.15].forEach((c, i) => {
    pop(o, 360 + i * 90, 760 + i * 140, from('table') + c, 0.24, 0.07);
    mallet(o, key(12 + ([0, 4, 7, 12][i] ?? 0)), from('table') + c, 0.26, 0.4);
  });
  SCORE.perfect(o, AT.end + 0.05);
  shimmer(o, [24, 28, 31].map(key), 44.6, 0.6, 0.03, 8);
  SCORE.press(o, AT.press);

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
