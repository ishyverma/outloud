import type { Face } from './moods';

/** Pip lives on a 400 by 400 sheet. The body is centred here. */
const CX = 200;
const CY = 208;
const RX = 126;
const RY = 114;

const r1 = (n: number) => Math.round(n * 10) / 10;

/** A woolly edge: one small bump after another around an oval. */
function wool(bumps: number, rx: number, ry: number, out: number) {
  const at = (i: number, k: number) => {
    const a = (i / bumps) * Math.PI * 2;
    return `${r1(Math.cos(a) * rx * k)} ${r1(Math.sin(a) * ry * k)}`;
  };
  let d = `M${at(0, 1)}`;
  for (let i = 0; i < bumps; i++) d += `Q${at(i + 0.5, out)} ${at(i + 1, 1)}`;
  return `${d}Z`;
}
export const BODY = wool(46, RX, RY, 1.075);
/** Two lobes over the eyes, with a dip between them. */
export const MASK =
  'M0 -55C16 -55 26 -66 52 -67C88 -68 108 -40 107 -6C106 40 58 64 0 64C-58 64 -106 40 -107 -6C-108 -40 -88 -68 -52 -67C-26 -66 -16 -55 0 -55Z';

/** What the voice, a blink and time add on top of a mood. */
export interface Extra {
  blink: number;
  talk: number;
  /** Bounces off the ground, for joy. */
  hop: number;
  breathe: number;
  squash: number;
  /** Added to the right arm while waving. */
  wave: number;
  /** Heights of the sound bars on the chest, from 0 to 1. */
  bars: readonly [number, number, number];
}
export const STILL: Extra = {
  blink: 1,
  talk: 0,
  hop: 0,
  breathe: 0,
  squash: 0,
  wave: 0,
  bars: [0.4, 0.8, 0.5],
};

const deg = (rad: number) => r1((rad * 180) / Math.PI);

/**
 * Every moving part, as SVG attributes. The server draws a still Pip from this and
 * the browser animates with it, so both always show the same character.
 */
export function pose(f: Face, x: Extra) {
  const lift = (f.lift + x.hop) * 90;
  const sy = 1 + x.squash + x.breathe * 0.012;
  // The face slides over the round body as it turns, and the ears go the other way.
  const fx = f.turn * 34;
  const fy = f.nod * 40;
  const REACH = 1.22;
  const arm = (up: number, inward: number, side: 1 | -1, more = 0) =>
    deg(-side * ((0.3 + up * 1.28 + more) * (1 - Math.min(1, inward)) - inward * REACH));

  const m = Math.max(0, f.mouth + x.talk * 0.13) * 118;
  const w = Math.max(5, f.wide * 104 * (1 - x.talk * 0.12));
  const s = f.smile * 92;
  // A smile with a small peak in the middle, over whatever is open below it.
  const top = `M${r1(-w)} ${r1(-s * 0.5)}Q${r1(-w * 0.5)} ${r1(s * 0.8)} 0 ${r1(s * 0.12)}Q${r1(w * 0.5)} ${r1(s * 0.8)} ${r1(w)} ${r1(-s * 0.5)}`;
  const opened = m > 2.5;
  const low = r1(m * 1.55 + Math.max(0, s) * 0.4);

  const open = Math.max(0, f.open) * x.blink;
  const joy = Math.min(1, Math.max(0, f.joy * 2 - 0.5));
  const eyes = ([-1, 1] as const).map((side) => ({
    eye: `translate(${side * 48} -7)`,
    white: r1(1 - joy),
    pupil: `translate(${r1(f.lookX * 11 - side * 5)} ${r1(-f.lookY * 11 + 2)}) scale(${r1(Math.min(1.12, 0.9 + f.open * 0.1) * 100) / 100})`,
    lid: `translate(0 ${r1(-104 + (1 - Math.min(1, open)) * 104)}) rotate(${deg(-side * f.browTilt * 0.35)})`,
    under: `translate(0 ${r1(82 - (1 - Math.min(1, open)) * 26 - (open > 0.5 ? (1 - Math.min(1, f.open)) * 30 : 0))})`,
    shut: open < 0.12 ? r1(1 - joy) : 0,
    arc: joy,
    brow: `translate(${side * 50} ${r1(-65 - f.browY * 95 - (side > 0 ? f.browSplit * 95 : 0))}) rotate(${deg(side * f.browTilt)})`,
  }));

  return {
    shadow: r1(Math.max(44, 86 - lift * 0.6)),
    all: `translate(${CX} ${r1(CY + 112 - lift)}) rotate(${deg(f.tilt * 0.8)}) scale(${r1((1 - x.squash * 0.7) * 1000) / 1000} ${r1(sy * 1000) / 1000}) translate(0 -112)`,
    face: `translate(${r1(fx)} ${r1(-6 + fy)}) scale(${r1((1 - Math.abs(f.turn) * 0.08) * 100) / 100} 1)`,
    ears: ([-1, 1] as const).map(
      (side) =>
        `translate(${r1(side * 78 - fx * 0.35)} ${r1(-80 - fy * 0.3)}) rotate(${deg(side * (0.42 - f.ears * 0.34))})`,
    ),
    tuft: `translate(${r1(-fx * 0.25)} -110) rotate(${deg(-f.tilt * 0.6 + f.ears * 0.1)})`,
    arms: [
      `translate(-116 34) rotate(${arm(f.left, f.leftIn, -1)})`,
      `translate(116 34) rotate(${arm(f.right, f.rightIn, 1, x.wave)})`,
    ],
    // The microphone leans from the hand towards the mouth, whatever the arm does.
    mic: `rotate(${deg(f.leftIn * REACH + 0.75)})`,
    eyes,
    blush: f.blush,
    mouthTop: top,
    mouthOpen: opened
      ? `${top}Q${r1(w * 0.86)} ${low} 0 ${low}Q${r1(-w * 0.86)} ${low} ${r1(-w)} ${r1(-s * 0.5)}Z`
      : 'M0 0Z',
    tongue: `translate(0 ${low}) scale(${r1((w / 15) * 100) / 100} ${opened ? r1(Math.min(1.5, m / 11) * 100) / 100 : 0})`,
    bars: x.bars.map((h) => `scale(1 ${r1((0.25 + h * 0.75) * 100) / 100})`),
  };
}
export type Pose = ReturnType<typeof pose>;
