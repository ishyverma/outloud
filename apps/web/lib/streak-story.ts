import type { FlameShape } from './flame';

/** When things happen, in seconds. The picture, the page and the sounds all read this. */
export const BEATS = {
  squash: 0.55,
  leap: 0.8,
  land: 1.3,
  stretch: 1.52,
  settle: 1.98,
  words: 2.15,
  week: 2.45,
  token: 2.75,
  stamp: 3.2,
  end: 3.7,
} as const;

const clamp = (n: number) => Math.min(1, Math.max(0, n));
/** From 0 to 1 between two moments, gently at both ends. */
const ramp = (t: number, from: number, to: number) => {
  const x = clamp((t - from) / (to - from));
  return x * x * (3 - 2 * x);
};
/** A spring let go at `from`: starts at 1, swings around 0 and dies out. */
const ring = (t: number, from: number, speed: number, fade: number) =>
  t < from ? 0 : Math.exp(-(t - from) * fade) * Math.cos((t - from) * speed);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

export interface StoryPose {
  shape: FlameShape;
  /** Off the ground, and turned, in degrees. */
  y: number;
  x: number;
  turn: number;
  size: number;
  /** 0 is cold and grey, 1 is burning. */
  lit: number;
  /** The shadow: how wide, and how bright the glow in it. */
  shadow: number;
  /** The rings of the landing, from 0 to 1. Below 0 there are none. */
  shock: number;
}

const HIGH = 185;

/** Where the flame is at any moment. `big` days leap higher and burn wilder. */
export function flameAt(t: number, big: boolean): StoryPose {
  const B = BEATS;
  const air = clamp((t - B.leap) / (B.land - B.leap));
  const flying = t >= B.leap && t < B.land;
  // It hangs at the top, the way a cartoon does.
  const arc = flying ? 1 - Math.abs(air * 2 - 1) ** 2.6 : 0;

  // First it shivers, then it sinks into a drop.
  const nervous = ramp(t, 0.3, B.squash) * (1 - ramp(t, B.squash, B.squash + 0.06));
  const melt = ramp(t, B.squash, B.squash + 0.09) * (1 - ramp(t, B.leap - 0.05, B.leap + 0.03));
  let tall = 1;
  let wide = 1;
  if (t < B.leap) {
    const gulp = ramp(t, B.squash, B.squash + 0.12);
    tall = mix(1, 0.78, gulp) - 0.16 * ramp(t, B.leap - 0.12, B.leap - 0.02);
    wide = mix(1, 1.12, gulp) + 0.14 * ramp(t, B.leap - 0.12, B.leap - 0.02);
  } else if (flying) {
    const rush = Math.abs(air * 2 - 1);
    tall = 0.92 + rush * 0.62;
    wide = 1 - rush * 0.2;
  } else if (t < B.stretch) {
    const flat = 1 - ramp(t, B.stretch - 0.07, B.stretch);
    tall = mix(1.5, 0.4 + 0.05 * Math.sin((t - B.land) * 40), flat);
    wide = mix(0.95, 1.42, flat);
  } else {
    const up = 1 - ramp(t, B.settle - 0.12, B.settle + 0.1);
    const roar = big ? 1.2 : 0.95;
    tall = 1 + up * roar + ring(t, B.settle, 15, 5.5) * -0.2 * (1 - up);
    wide = 1 - up * 0.08 + ring(t, B.settle, 15, 5.5) * 0.14 * (1 - up);
  }
  const roaring = t >= B.stretch ? 1 - ramp(t, B.settle, B.settle + 0.35) : 0;
  const lit = ramp(t, B.squash + 0.07, B.leap - 0.04);
  return {
    shape: {
      tall,
      wide,
      melt,
      lean: flying ? Math.cos(air * Math.PI) * 0.3 : 0,
      wild: mix(0.02, 0.42, ramp(t, B.leap, B.settle)) + roaring * 1.5 + (flying ? 0.7 : 0),
      time: t * (1 + roaring * 0.6),
    },
    x: Math.sin(t * 70) * nervous * 3,
    y: arc * (big ? HIGH * 1.15 : HIGH),
    // Once around in the air.
    turn: flying ? 360 * ramp(air, 0.08, 0.9) : 0,
    size: flying ? mix(1, 0.78, arc) : 1 + (big ? 0.2 * ramp(t, B.stretch, B.settle) : 0),
    lit,
    shadow: flying ? mix(1, 0.5, arc) : 1 + (wide - 1) * 0.8,
    shock: t >= B.land ? (t - B.land) / 0.42 : -1,
  };
}

/** The ribbon of fire behind the leap, as path data. Empty when there is none. */
export function trailAt(t: number, big: boolean): string[] {
  const { leap, land } = BEATS;
  if (t < leap || t > land + 0.09) return [];
  return [0, Math.PI * 0.9].map((phase, k) => {
    const long = k ? 0.13 : 0.24;
    const left: string[] = [];
    const right: string[] = [];
    const N = 16;
    const spot = (at: number) => {
      const p = flameAt(Math.max(leap, Math.min(land - 0.001, at)), big);
      const a = (at - leap) * 13 + phase;
      const r = (k ? 62 : 88) * clamp((at - leap) * 9) * clamp((land - at) * 7);
      return [Math.cos(a) * r, -p.y - 95 + Math.sin(a) * r * 0.55] as const;
    };
    for (let i = 0; i <= N; i++) {
      const f = i / N;
      const at = t - f * long;
      if (at < leap) break;
      const [x, y] = spot(at);
      const [bx, by] = spot(at - 0.012);
      const [dx, dy] = [x - bx, y - by];
      const n = Math.hypot(dx, dy) || 1;
      // Fat behind the flame and pointed at both ends.
      const w =
        Math.sin(Math.min(1, f * 1.25 + 0.12) * Math.PI) ** 0.8 *
        (k ? 9 : 19) *
        (1 - ramp(t, land - 0.02, land + 0.09));
      left.push(`${(x - (dy / n) * w).toFixed(1)} ${(y + (dx / n) * w).toFixed(1)}`);
      right.unshift(`${(x + (dy / n) * w).toFixed(1)} ${(y - (dx / n) * w).toFixed(1)}`);
    }
    return left.length > 2 ? `M${[...left, ...right].join('L')}Z` : '';
  });
}

export interface Spark {
  x: number;
  y: number;
  r: number;
  turn: number;
  kind: 0 | 1 | 2;
}
/** A fixed sort of chance, so every run looks the same and can be filmed. */
const luck = (i: number, k: number) => {
  const s = Math.sin(i * 127.1 + k * 311.7) * 43_758.545;
  return s - Math.floor(s);
};
/** Sparks from the leap, the landing and the roar. */
export function sparksAt(t: number, big: boolean): Spark[] {
  const out: Spark[] = [];
  const burst = (
    from: number,
    n: number,
    speed: number,
    up: number,
    base: number,
    life: number,
  ) => {
    const age = t - from;
    if (age < 0 || age > life) return;
    for (let i = 0; i < n; i++) {
      const id = i + Math.round(from * 100);
      const side = (luck(id, 1) - 0.5) * 2;
      const vx = side * speed * (0.5 + luck(id, 2));
      const vy = up * (0.55 + luck(id, 3) * 0.75);
      out.push({
        x: side * 40 + vx * age,
        y: -base - vy * age + 620 * age * age,
        r: (4 + luck(id, 4) * 6) * (1 - age / life) ** 0.6,
        turn: age * 500 * side,
        kind: (i % 3) as 0 | 1 | 2,
      });
    }
  };
  burst(BEATS.leap, 9, 190, 300, 10, 0.7);
  burst(BEATS.land, big ? 22 : 13, 430, 420, 14, 0.8);
  burst(BEATS.stretch + 0.1, big ? 16 : 8, 120, 640, 210, 0.95);
  if (big) burst(BEATS.settle, 18, 420, 560, 160, 1.1);
  return out;
}
