/**
 * The streak flame. One soft outline with a tall middle and two smaller tongues at
 * the sides, like Pip's ears, that can stretch, lean, melt into a drop and lick at
 * the air. Every picture of it on the site comes from here, moving or still.
 *
 * It stands on (0, 0) and is about 200 wide and 270 tall, with y pointing down.
 */
export interface FlameShape {
  /** Height and width. 1 is at rest. */
  tall: number;
  wide: number;
  /** 0 is a flame, 1 is a rounded drop of liquid. */
  melt: number;
  /** Tilts the top, in widths. */
  lean: number;
  /** How hard it flickers. */
  wild: number;
  /** Seconds, for the flicker. */
  time: number;
}
export const CALM: FlameShape = { tall: 1, wide: 1, melt: 0, lean: 0, wild: 0, time: 0 };

type Point = [x: number, y: number, soft: number];
/** Around the outline, from the bottom and up the right side. `soft` is how round a corner is. */
const OUTLINE: Point[] = [
  [0, 0, 1.1],
  [0.5, 0.075, 1],
  [0.83, 0.34, 1],
  [0.9, 0.68, 1],
  [0.83, 0.98, 1],
  [0.68, 1.2, 0.62],
  [0.47, 1.12, 0.9],
  [0.29, 1.3, 1],
  [0.05, 1.66, 0.6],
  [-0.2, 1.42, 1],
  [-0.42, 1.25, 0.9],
  [-0.67, 1.43, 0.6],
  [-0.85, 1.06, 1],
  [-0.92, 0.68, 1],
  [-0.84, 0.33, 1],
  [-0.5, 0.075, 1],
];
/** The bright heart: a drop with a point. */
const HEART: Point[] = [
  [0, 0, 1.15],
  [0.22, 0.075, 1.1],
  [0.31, 0.27, 1.1],
  [0.21, 0.48, 1],
  [0.015, 0.74, 0.55],
  [-0.2, 0.48, 1],
  [-0.31, 0.27, 1.1],
  [-0.22, 0.075, 1.1],
];
const SIZE = 108;
const r1 = (n: number) => Math.round(n * 10) / 10;

/** A closed curve through all the points. A corner with little `soft` comes to a tip. */
function curve(p: Point[]): string {
  const n = p.length;
  const at = (i: number) => p[(i + n) % n] as Point;
  let d = `M${r1(at(0)[0])} ${r1(at(0)[1])}`;
  for (let i = 0; i < n; i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const k = 1 / 6;
    d += `C${r1(b[0] + (c[0] - a[0]) * k * b[2])} ${r1(b[1] + (c[1] - a[1]) * k * b[2])} ${r1(
      c[0] - (e[0] - b[0]) * k * c[2],
    )} ${r1(c[1] - (e[1] - b[1]) * k * c[2])} ${r1(c[0])} ${r1(c[1])}`;
  }
  return `${d}Z`;
}

function bend(points: Point[], s: FlameShape, size: number, lag: number, drop = 1): Point[] {
  const n = points.length;
  return points.map(([x, y, soft], i) => {
    // Where this point would be on a fat drop of the same thing.
    const angle = (i / n) * Math.PI * 2 - Math.PI / 2;
    const flat = Math.cos(angle);
    const round = Math.sin(angle);
    const dropX = Math.sign(flat) * Math.abs(flat) ** 0.72 * 1.12 * drop;
    const dropY = (0.44 + Math.sign(round) * Math.abs(round) ** 0.8 * 0.44) * drop;

    const up = y / 1.66;
    const t = s.time - lag;
    // Each tongue has its own rhythm, and the higher it is the further it goes.
    const lick =
      s.wild *
      up ** 1.6 *
      (Math.sin(t * 9.3 + x * 4.1) * 0.13 + Math.sin(t * 15.7 - x * 6.3) * 0.07);
    const sway =
      s.wild *
      up ** 1.4 *
      (Math.sin(t * 5.1 - up * 2.6) * 0.1 + Math.sin(t * 11.9 - up * 4) * 0.045);
    // A flame that is pulled up gets thin at the top and keeps its belly.
    const thin = 1 - Math.max(0, s.tall - 1) * 0.34 * up;
    const fx = (x * thin + s.lean * up * up + sway) * s.wide;
    const fy = y * 1.08 * s.tall * (1 + lick);
    const m = s.melt;
    return [
      (fx * (1 - m) + dropX * s.wide * m) * size,
      -(fy * (1 - m) + dropY * s.tall * m) * size,
      soft + (1 - soft) * m,
    ];
  });
}

/** The three layers, as path data. The inner ones trail behind the outer one a little. */
export function flame(s: FlameShape) {
  const inner = (k: number, up: number, lag: number) =>
    bend(OUTLINE, { ...s, lean: s.lean * 0.8 }, SIZE * k, lag).map(
      ([x, y, soft]): Point => [x, y - up * SIZE * (1 - s.melt * 0.4), soft],
    );
  const heart = bend(
    HEART,
    {
      ...s,
      tall: 1 + (s.tall - 1) * 0.75,
      wide: 1 + (s.wide - 1) * 0.6,
      melt: s.melt,
      lean: s.lean * 0.4,
      wild: s.wild * 0.8,
    },
    SIZE,
    0.09,
    0.42,
  ).map(([x, y, soft]): Point => [x, y - 0.2 * SIZE * (1 - s.melt * 0.3), soft]);
  return {
    outer: curve(bend(OUTLINE, s, SIZE, 0)),
    middle: curve(inner(0.74, 0.11, 0.045)),
    heart: curve(heart),
  };
}
export const FLAME_AT_REST = flame(CALM);
