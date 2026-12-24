import { BEATS } from '../streak-story';
import {
  bass,
  bell,
  brass,
  crackle,
  key,
  mallet,
  type Out,
  pop,
  shimmer,
  thump,
  whoosh,
} from './kit';

/** Everything is in C, so any two sounds that overlap still agree. */
const MAJOR = [0, 2, 4, 5, 7, 9, 11, 12];
const HIGH = [24, 28, 31, 36].map(key);

/** The end of a game: up, over the top, and home. */
function fanfare(o: Out, t: number, grand: boolean) {
  [7, 12, 16].forEach((n, i) => {
    mallet(o, key(n), t + i * 0.085, 0.26);
  });
  const hit = t + 0.27;
  mallet(o, key(19), hit, 0.32, 0.8);
  bell(o, key(31), hit, 0.09);
  brass(o, [0, 4, 7, 12].map(key), hit, 0.2, 0.26);
  bass(o, key(-24), hit, 0.3, 0.4);
  brass(o, [5, 9, 12, 17].map(key), hit + 0.34, 0.18, 0.2);
  bass(o, key(-19), hit + 0.34, 0.26, 0.3);
  mallet(o, key(21), hit + 0.34, 0.26);
  brass(o, [7, 11, 14, 19].map(key), hit + 0.58, 0.19, 0.16);
  bass(o, key(-17), hit + 0.58, 0.26, 0.26);
  mallet(o, key(23), hit + 0.58, 0.26);
  const home = hit + 0.82;
  brass(o, [0, 7, 12, 16].map(key), home, 0.23, grand ? 0.95 : 0.7);
  bass(o, key(-24), home, 0.34, 0.9);
  thump(o, home, 0.28, 120);
  mallet(o, key(24), home, 0.32, 1);
  bell(o, key(36), home, 0.11, 1.6);
  shimmer(o, HIGH, home + 0.08, grand ? 0.9 : 0.55, 0.036, grand ? 14 : 8);
  if (grand) whoosh(o, 500, 5200, home - 0.24, 0.3, 0.1);
}

/** Every sound the site can make. Each is written for a time, so they can be lined up. */
export const SCORE = {
  /** Picking something up. */
  tap: (o: Out, t: number) => pop(o, 460, 720, t, 0.42, 0.05),
  /** A big button. */
  press: (o: Out, t: number) => {
    mallet(o, key(7), t, 0.36, 0.2);
    pop(o, 240, 340, t, 0.24, 0.06);
  },
  open: (o: Out, t: number) => {
    pop(o, 300, 820, t, 0.4, 0.09);
    bell(o, key(31), t + 0.05, 0.05, 0.4);
  },
  close: (o: Out, t: number) => pop(o, 640, 270, t, 0.36, 0.08),
  drop: (o: Out, t: number) => {
    thump(o, t, 0.46, 190);
    mallet(o, key(-5), t, 0.2, 0.16);
  },
  flip: (o: Out, t: number) => {
    whoosh(o, 900, 2600, t, 0.12, 0.12);
    pop(o, 380, 560, t + 0.07, 0.32, 0.055);
  },
  /** Two notes up, and the second one rings. A run of right answers climbs the scale. */
  right: (o: Out, t: number, run = 1) => {
    const n = MAJOR[Math.min(7, Math.max(0, run - 1))] ?? 0;
    mallet(o, key(16 + n), t, 0.3, 0.3);
    mallet(o, key(23 + n), t + 0.095, 0.32, 0.6);
    bell(o, key(23 + n), t + 0.095, 0.12, 1.1);
    if (run >= 3) bell(o, key(28 + n), t + 0.19, 0.07, 1);
    if (run >= 5) shimmer(o, HIGH, t + 0.24, 0.35, 0.026, 6);
  },
  /** Low, soft and short. It says no without telling you off. */
  wrong: (o: Out, t: number) => {
    mallet(o, key(-1), t, 0.3, 0.26);
    mallet(o, key(-6), t + 0.13, 0.34, 0.42);
    bass(o, key(-18), t + 0.13, 0.16, 0.34);
  },
  slip: (o: Out, t: number) => {
    mallet(o, key(-3), t, 0.24, 0.14);
    mallet(o, key(-4), t + 0.06, 0.18, 0.14);
  },
  /** Several right in a row: Pip runs past. */
  combo: (o: Out, t: number) => {
    whoosh(o, 420, 3400, t, 0.42, 0.22);
    [12, 16, 19, 24].forEach((n, i) => {
      mallet(o, key(n), t + 0.1 + i * 0.065, 0.32, 0.35);
    });
    brass(o, [12, 16, 19].map(key), t + 0.37, 0.27, 0.26);
    bell(o, key(36), t + 0.37, 0.08);
  },
  start: (o: Out, t: number) => {
    whoosh(o, 260, 1700, t, 0.3, 0.09);
    mallet(o, key(7), t + 0.14, 0.24, 0.3);
    mallet(o, key(12), t + 0.24, 0.28, 0.5);
    bell(o, key(24), t + 0.24, 0.05, 0.8);
  },
  win: (o: Out, t: number) => fanfare(o, t, false),
  perfect: (o: Out, t: number) => fanfare(o, t, true),
  /** One notch of a bar filling up. */
  notch: (o: Out, t: number, step = 0) => mallet(o, key(12 + step * 2), t, 0.34, 0.18),
  full: (o: Out, t: number) => {
    mallet(o, key(19), t, 0.36, 0.4);
    bell(o, key(31), t + 0.05, 0.16, 1);
  },
  leave: (o: Out, t: number) => {
    mallet(o, key(4), t, 0.26, 0.4);
    mallet(o, key(0), t + 0.17, 0.26, 0.6);
    bell(o, key(12), t + 0.17, 0.03, 0.8);
  },
  rattle: (o: Out, t: number) => {
    for (const [i, at] of [0, 0.1, 0.19, 0.27].entries()) {
      thump(o, t + at, 0.13 - i * 0.02, 260);
      mallet(o, key(-8 + (i % 2) * 3), t + at, 0.09, 0.06);
    }
  },
  chest: (o: Out, t: number) => {
    // The hinge, the light, the coins, and then the toy.
    whoosh(o, 180, 900, t, 0.22, 0.13);
    thump(o, t + 0.16, 0.42, 130);
    brass(o, [0, 7, 12, 16].map(key), t + 0.17, 0.27, 0.55);
    bass(o, key(-24), t + 0.17, 0.28, 0.6);
    const chime = [0, 4, 7, 9, 12];
    for (let i = 0; i < 15; i++) {
      const n = chime[Math.floor(Math.random() * chime.length)] ?? 0;
      bell(o, key(36 + n), t + 0.22 + i * 0.042 + Math.random() * 0.03, 0.03, 0.22);
    }
    [12, 16, 19, 24, 28, 31].forEach((n, i) => {
      mallet(o, key(n), t + 0.4 + i * 0.07, 0.25, 0.5);
    });
    bell(o, key(36), t + 0.84, 0.13, 1.8);
    shimmer(o, HIGH, t + 0.9, 0.7, 0.03, 10);
  },
  /** The whole streak moment, beat by beat with the picture. */
  streak: (o: Out, t: number, big = 0) => {
    const at = (k: keyof typeof BEATS) => t + BEATS[k];
    // Cold: one thin note, and a breath in.
    bell(o, key(16), t + 0.05, 0.035, 0.7);
    whoosh(o, 260, 900, t + 0.3, 0.34, 0.06);
    pop(o, 520, 150, at('squash'), 0.24, 0.12);
    // It catches, and leaps.
    crackle(o, at('squash') + 0.1, 0.5, 0.085, 22);
    whoosh(o, 340, 4300, at('leap') - 0.02, 0.4, 0.3);
    [0, 4, 7, 12, 16].forEach((n, i) => {
      mallet(o, key(n + 7), at('leap') + 0.03 + i * 0.062, 0.17, 0.25);
    });
    // Down it comes, and the number turns over.
    whoosh(o, 2600, 260, at('land') - 0.16, 0.18, 0.18);
    thump(o, at('land'), 0.74, 165);
    brass(o, [0, 7, 12, 16].map(key), at('land') + 0.02, 0.23, 0.2);
    bass(o, key(-24), at('land') + 0.02, 0.32, 0.4);
    pop(o, 300, 900, at('land') + 0.14, 0.18, 0.08);
    // The roar, going up.
    whoosh(o, 420, 2100, at('stretch') - 0.03, 0.52, 0.17);
    crackle(o, at('stretch'), 0.75, 0.07, 30);
    [12, 16, 19].forEach((n, i) => {
      mallet(o, key(n), at('stretch') + i * 0.1, 0.22, 0.4);
    });
    brass(o, [5, 9, 12, 17].map(key), at('stretch') + 0.02, 0.17, 0.36);
    // Home.
    brass(o, [0, 7, 12, 16, 19].map(key), at('settle'), 0.23, big ? 0.7 : 0.5);
    bass(o, key(-24), at('settle'), 0.32, 0.8);
    mallet(o, key(24), at('settle'), 0.3, 1);
    bell(o, key(31), at('settle'), 0.11, 1.5);
    shimmer(o, HIGH, at('settle') + 0.06, 0.5, 0.03, 8);
    // Today drops into its place.
    for (const i of [0, 1, 2])
      pop(o, 420 + i * 120, 700 + i * 160, at('token') + i * 0.12, 0.09, 0.05);
    thump(o, at('stamp'), 0.36, 210);
    mallet(o, key(19), at('stamp'), 0.26, 0.4);
    bell(o, key(31), at('stamp') + 0.02, 0.12, 1.1);
    if (big) fanfare(o, at('stamp') + 0.3, true);
  },
} satisfies Record<string, (o: Out, t: number, n?: number) => void>;
export type SoundName = keyof typeof SCORE;
