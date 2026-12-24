import { CanvasTexture, SRGBColorSpace } from 'three';
import type { Mood } from '../../lib/moods';
import { track } from '../parts';
import { Drawing } from './actor';
import { day, night, stack } from './acts-one';
import { duel, Fire, icon, name, phone, search, streak, talk, treasure } from './acts-two';
import { type Cut, clamp, Film, fastIn, fastOut, H, seg, W } from './engine';
import { AT, LENGTH, WORDS } from './timeline.mjs';

const MOODS: [at: number, mood: Mood][] = [
  [0, 'sleepy'],
  [0.5, 'caring'],
  [AT.look - 0.2, 'surprised'],
  [AT.slow + 0.05, 'thinking'],
  [AT.shout - 0.12, 'cheer'],
  [4.8, 'happy'],
  [6.8, 'proud'],
  [7.4, 'happy'],
  [8.4, 'surprised'],
  [9.2, 'happy'],
  [10.6, 'proud'],
  [11.68, 'surprised'],
  [12.7, 'proud'],
  [13.6, 'curious'],
  [14.05, 'surprised'],
  [14.4, 'curious'],
  [AT.found - 0.1, 'proud'],
  [16.4, 'happy'],
  [18.35, 'curious'],
  [18.7, 'happy'],
  [19.2, 'proud'],
  [20.6, 'surprised'],
  [21.35, 'happy'],
  [22.2, 'thinking'],
  [23.2, 'happy'],
  [AT.accepted, 'proud'],
  [25, 'curious'],
  [AT.say, 'thinking'],
  [27.3, 'surprised'],
  [AT.ring - 0.1, 'proud'],
  [29.3, 'surprised'],
  [30, 'happy'],
  [31.4, 'proud'],
  [32.8, 'surprised'],
  [33.4, 'curious'],
  [AT.open - 0.02, 'surprised'],
  [34.7, 'proud'],
  [36.9, 'surprised'],
  [38.9, 'happy'],
  [39.5, 'wave'],
];
/** The one who races Pip has feelings too. */
const THEIRS: [at: number, mood: Mood][] = [
  [0, 'happy'],
  [17, 'proud'],
  [18.28, 'surprised'],
  [18.75, 'caring'],
  [19.7, 'proud'],
];
const BLINKS = [
  1.5, 5.2, 7.3, 9.6, 11.1, 13.9, 17.2, 19.9, 22.4, 25.8, 27.6, 31.3, 34.8, 38.6, 40.3,
];

let film: Film;
let cut: (t: number) => Cut;
let mine: ReturnType<typeof track> = [];
let theirs: ReturnType<typeof track> = [];
const pip = new Drawing();
const rival = new Drawing('hue-rotate(138deg) saturate(1.15)');
const fire = new Fire();

/** What is on the phone: the real site, recorded picture by picture. */
const page = document.createElement('canvas');
page.width = 780;
page.height = 1688;
const pageMap = new CanvasTexture(page);
pageMap.colorSpace = SRGBColorSpace;
pageMap.anisotropy = 8;
async function show(t: number) {
  // Typing first, then a pause, and the verdict on its beat.
  const n =
    t < 23.4 ? 4 + seg(t, 21.55, 23.1, (x) => x) * 62 : 71 + (t - (AT.accepted as number)) * 30;
  const img = new Image();
  img.src = `clips/code/${String(Math.max(0, Math.min(191, Math.floor(n)))).padStart(3, '0')}.jpg`;
  await img.decode();
  page.getContext('2d')?.drawImage(img, 0, 0, page.width, page.height);
  pageMap.needsUpdate = true;
}

/** One line at the top. Its words rise one after another. */
const line = document.createElement('div');
line.style.cssText = `position:absolute;left:6%;right:6%;top:${H > W ? H * 0.105 : H * 0.062}px;text-align:center;font:800 ${H > W ? W * 0.074 : H * 0.07}px/1.08 Bricolage;letter-spacing:-0.02em;text-wrap:balance;color:#fff;paint-order:stroke fill;-webkit-text-stroke:${H > W ? W * 0.017 : H * 0.0165}px #000;stroke-linejoin:round`;
/** White letters with a thick edge, in the darkest colour of the world behind them. */
const EDGE: [from: number, color: string][] = [
  [0, '#1b1a5e'],
  [5, '#1a4fc4'],
  [9, '#c23a78'],
  [12.9, '#0a7566'],
  [16.4, '#3c27b0'],
  [20.8, '#1a3dc4'],
  [25.2, '#5a35c9'],
  [29.4, '#6a1b3e'],
  [32.8, '#2c189c'],
];
function say(t: number) {
  const now = (WORDS as [number, number, string][]).find(([a, b]) => t >= a && t < b);
  if (!now) {
    line.textContent = '';
    return;
  }
  const [from, to, words] = now;
  line.style.webkitTextStrokeColor = EDGE.findLast(([from]) => t >= from)?.[1] ?? '#1b1a5e';
  line.innerHTML = words
    .split(' ')
    .map((w, i) => {
      const p = seg(t, from + i * 0.055, from + 0.3 + i * 0.055, fastOut);
      const gone = seg(t, to - 0.16, to, fastIn);
      return `<span style="display:inline-block;margin:0 .13em;opacity:${clamp(p * 1.5) * (1 - gone)};transform:translateY(${(1 - p) * 0.7 - gone * 0.4}em) rotate(${(1 - p) * 5}deg)">${w}</span>`;
    })
    .join('');
}

Object.assign(window, {
  load: async (level: number[]) => {
    await Promise.all([
      document.fonts.load('800 20px Bricolage'),
      document.fonts.load('500 20px Geist'),
    ]);
    const part = { length: LENGTH, places: [[0, 0, 0, 0]] as [number, number, number, number][] };
    mine = track(level, { ...part, moods: MOODS, blinks: BLINKS });
    theirs = track(
      level.map(() => 0),
      { ...part, moods: THEIRS, blinks: BLINKS.map((b) => b + 0.4) },
    );
    const host = document.getElementById('film') as HTMLElement;
    film = new Film(host);
    host.append(line);
    const shots = {
      night: night(film, pip),
      day: day(film, pip),
      stack: stack(film, pip),
      search: search(film, pip),
      duel: duel(film, pip, rival),
      phone: phone(film, pip, pageMap),
      talk: talk(film, pip),
      streak: streak(film, pip, fire),
      treasure: treasure(film, pip),
      name: name(film, pip, await icon()),
    };
    /** A star, or a ring, that opens from one shot into the next. */
    const through = (
      t: number,
      from: number,
      long: number,
      a: keyof typeof shots,
      b: keyof typeof shots,
      star: Omit<NonNullable<Cut['star']>, 'open' | 'turn'>,
    ): Cut => ({
      shot: shots[a],
      next: shots[b],
      star: {
        ...star,
        open: 0.02 + seg(t, from, from + long, (n) => n ** 1.7) * 4.6,
        turn: t * 0.5,
      },
    });
    cut = (t) => {
      if (t < AT.shout) return { shot: shots.night };
      if (t < 4.5)
        return through(t, AT.shout - 0.02, 0.77, 'night', 'day', {
          x: 0,
          y: -0.06,
          colors: ['#ffc531', '#ffffff'],
        });
      if (t < 8.93) return { shot: shots.day };
      if (t < 13.02) return { shot: shots.stack };
      if (t < 16.12) return { shot: shots.search };
      if (t < 16.75)
        return through(t, 16.12, 0.63, 'search', 'duel', {
          x: 0,
          y: 0.2,
          colors: ['#ff7db1', '#ffffff'],
        });
      if (t < 20.52) return { shot: shots.duel };
      if (t < 24.85) return { shot: shots.phone };
      if (t < 25.45)
        return through(t, 24.85, 0.6, 'phone', 'talk', {
          x: 0,
          y: 0,
          colors: ['#35cf9b', '#ffffff'],
        });
      if (t < AT.light) return { shot: shots.talk };
      if (t < 29.62)
        return through(t, AT.light, 0.62, 'talk', 'streak', {
          x: 0,
          y: 0,
          colors: ['#ffc531', '#fff3c4'],
          round: true,
        });
      if (t < 32.86) return { shot: shots.streak };
      if (t < 36.72) return { shot: shots.treasure };
      if (t < 37.12)
        return through(t, 36.72, 0.42, 'treasure', 'name', {
          x: 0,
          y: 0,
          colors: ['#ffc531', '#ffffff'],
        });
      return { shot: shots.name };
    };
  },
  seek: async (t: number, samples = 8) => {
    const n = Math.min(mine.length - 1, Math.round(t * 60));
    const f = mine[n];
    if (!f) return;
    const still = { squash: 0, hop: 0 };
    await pip.draw(f.face, { ...f.extra, ...still }, { mic: t > AT.slow + 0.1 && t < 4.75 });
    const o = theirs[n];
    if (o && t > 16 && t < 20.7) await rival.draw(o.face, { ...o.extra, ...still });
    if (t > 20.4 && t < 25.6) await show(t);
    if (t > 28.9 && t < 33) fire.draw(t);
    film.draw(cut(t), t, samples);
    say(t);
  },
});
