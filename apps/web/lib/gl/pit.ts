/**
 * Physics for the toys. They are balls that slide on a sheet of glass in front of
 * the page, but spin freely, which is all the eye asks for. Pixels and seconds,
 * with y pointing down, and no idea that WebGL exists.
 */
export interface Body {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  /** Where it belongs, for toys that float. */
  home: { x: number; y: number };
  /** Rotation, as a quaternion, and how fast it turns around each axis. */
  q: [number, number, number, number];
  w: [number, number, number];
  /** The way it likes to face when it is left alone. */
  rest: [number, number, number, number];
  held?: boolean;
  /** Not in the world yet. Counts down. */
  wait: number;
  /** Something held it up during this step. */
  touching?: boolean;
}
export interface World {
  w: number;
  h: number;
  /** Toys fall and pile up on this line. Without one they float home. */
  floor?: number;
  /** Round things that never move, like Pip. */
  solids: { x: number; y: number; r: number }[];
  /** Boxes with a flat top, like a window. Everything below and right of the corner is solid. */
  ledge?: { x: number; y: number };
}
export interface Pointer {
  x: number;
  y: number;
  vx: number;
  vy: number;
  down: boolean;
}

export const quat = (x: number, y: number, z: number): Body['q'] => {
  const [a, b, c] = [x / 2, y / 2, z / 2];
  const [sa, ca, sb, cb, sc, cc] = [
    Math.sin(a),
    Math.cos(a),
    Math.sin(b),
    Math.cos(b),
    Math.sin(c),
    Math.cos(c),
  ];
  return [
    sa * cb * cc + ca * sb * sc,
    ca * sb * cc - sa * cb * sc,
    ca * cb * sc + sa * sb * cc,
    ca * cb * cc - sa * sb * sc,
  ];
};
const times = (a: Body['q'], b: Body['q']): Body['q'] => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];

const GRAVITY = 2300;
const BOUNCE = 0.34;
const STEP = 1 / 120;

function turn(b: Body, dt: number, still: number) {
  // The shortest way back to facing you, stronger the calmer things are.
  const back = times(b.rest, [-b.q[0], -b.q[1], -b.q[2], b.q[3]]);
  const side = back[3] < 0 ? -1 : 1;
  const pull = 46 * still;
  const drag = Math.exp(-(1.1 + 5.5 * still) * dt);
  for (const i of [0, 1, 2] as const) b.w[i] = (b.w[i] + back[i] * side * 2 * pull * dt) * drag;
  const spin = times([b.w[0] * dt * 0.5, b.w[1] * dt * 0.5, b.w[2] * dt * 0.5, 0], b.q);
  const q: Body['q'] = [b.q[0] + spin[0], b.q[1] + spin[1], b.q[2] + spin[2], b.q[3] + spin[3]];
  const n = Math.hypot(...q) || 1;
  b.q = [q[0] / n, q[1] / n, q[2] / n, q[3] / n];
}

/** Pushes one ball out of something round, and returns how hard they hit. */
function bump(a: Body, x: number, y: number, r: number, vx: number, vy: number, share: number) {
  const [dx, dy] = [a.x - x, a.y - y];
  const far = Math.hypot(dx, dy) || 0.01;
  const deep = a.r + r - far;
  if (deep <= 0) return;
  const [nx, ny] = [dx / far, dy / far];
  a.touching = true;
  if (!a.held) {
    a.x += nx * deep * share;
    a.y += ny * deep * share;
  }
  const along = (a.vx - vx) * nx + (a.vy - vy) * ny;
  if (along >= 0) return;
  // A slow touch shouldn't bounce, or a pile never comes to rest.
  const hit = -(1 + (along < -90 ? BOUNCE : 0)) * along * share;
  if (!a.held) {
    a.vx += nx * hit;
    a.vy += ny * hit;
  }
  // Resting against something isn't a hit, and shouldn't set it spinning.
  if (along > -60) return;
  const across = (a.vx - vx) * -ny + (a.vy - vy) * nx;
  a.w[2] -= (across / a.r) * 0.16;
  a.w[1] += (along / a.r) * 0.1 * Math.sign(nx || 1);
}

function land(b: Body, y: number, dt: number) {
  b.y = y - b.r;
  b.touching = true;
  b.vy = b.vy > 90 ? -b.vy * BOUNCE : 0;
  // Friction, and a ball that slides has to roll.
  b.vx *= Math.exp(-3.2 * dt);
  b.w[2] += (-b.vx / b.r - b.w[2]) * Math.min(1, dt * 14);
}

function step(bodies: Body[], world: World, p: Pointer | undefined, dt: number, t: number) {
  bodies.forEach((b, i) => {
    if (b.wait > 0) {
      b.wait -= dt;
      return;
    }
    if (b.held && p) {
      // On a short elastic, so a throw keeps its speed.
      b.vx += ((p.x - b.x) * 260 - b.vx * 26) * dt;
      b.vy += ((p.y - b.y) * 260 - b.vy * 26) * dt;
      b.w[1] += b.vx * dt * 0.05;
      b.w[0] += b.vy * dt * 0.05;
    } else if (world.floor === undefined) {
      const bob = Math.sin(t * 1.3 + i * 1.9) * 7;
      b.vx += ((b.home.x - b.x) * 26 - b.vx * 4.6) * dt;
      b.vy += ((b.home.y + bob - b.y) * 26 - b.vy * 4.6) * dt;
    } else b.vy += GRAVITY * dt;
    if (p && !p.down && !b.held) {
      // The pointer is a finger pushed through the pile.
      const [dx, dy] = [b.x - p.x, b.y - p.y];
      const far = Math.hypot(dx, dy) || 1;
      const reach = b.r + 26;
      if (far < reach) {
        const push = (1 - far / reach) * 5200;
        b.vx += ((dx / far) * push + p.vx * 7) * dt;
        b.vy += ((dy / far) * push + p.vy * 7) * dt;
        b.w[1] += p.vx * dt * 0.05;
        b.w[0] += p.vy * dt * 0.05;
      }
    }
    b.x += b.vx * dt;
    b.y += b.vy * dt;
  });

  const here = bodies.filter((b) => b.wait <= 0);
  for (let i = 0; i < here.length; i++) {
    const a = here[i] as Body;
    for (let j = i + 1; j < here.length; j++) {
      const b = here[j] as Body;
      const [bx, by, bvx, bvy] = [b.x, b.y, b.vx, b.vy];
      const [ax, ay, avx, avy] = [a.x, a.y, a.vx, a.vy];
      bump(a, bx, by, b.r, bvx, bvy, 0.5);
      bump(b, ax, ay, a.r, avx, avy, 0.5);
    }
    // Floating toys pass behind Pip. Only a pile has to respect it.
    if (world.floor !== undefined) for (const s of world.solids) bump(a, s.x, s.y, s.r, 0, 0, 1);
  }
  const { ledge } = world;
  for (const b of here) {
    if (ledge && world.floor !== undefined && b.y + b.r > ledge.y && b.x + b.r > ledge.x) {
      if (b.x >= ledge.x && b.y < ledge.y + b.r) land(b, ledge.y, dt);
      else if (b.y >= ledge.y) {
        // Beside it: the window's edge is a wall.
        b.x = Math.min(b.x, ledge.x - b.r);
        b.vx = Math.min(0, -b.vx * BOUNCE);
      } else bump(b, ledge.x, ledge.y, 0, 0, 0, 1);
    }
    if (b.x < b.r || b.x > world.w - b.r) {
      b.x = Math.min(world.w - b.r, Math.max(b.r, b.x));
      b.vx *= -BOUNCE;
    }
    if (world.floor !== undefined && b.y > world.floor - b.r) land(b, world.floor, dt);
    const pace = Math.hypot(b.vx, b.vy);
    if (b.touching && !b.held && pace < 70) {
      // Things that lean on each other settle, instead of trembling forever.
      const calm = Math.exp(-(pace < 25 ? 26 : 7) * dt);
      b.vx *= calm;
      b.vy *= calm;
    }
    b.touching = false;
    turn(b, dt, b.held ? 0.05 : Math.max(0, 1 - pace / (world.floor === undefined ? 420 : 150)));
  }
}

/** Moves everything on by `dt` seconds. True while something is still moving. */
export function advance(
  bodies: Body[],
  world: World,
  p: Pointer | undefined,
  dt: number,
  t: number,
): boolean {
  const steps = Math.max(1, Math.round(Math.min(dt, 0.05) / STEP));
  const was = bodies.map((b) => [b.x, b.y] as const);
  for (let i = 0; i < steps; i++) step(bodies, world, p, STEP, t + i * STEP);
  // By distance and not by speed: a toy lying on another keeps a little speed
  // from gravity, though it isn't going anywhere.
  return bodies.some((b, i) => {
    const [x, y] = was[i] ?? [b.x, b.y];
    const went = Math.hypot(b.x - x, b.y - y) / (steps * STEP);
    return b.wait > 0 || b.held || went > 7 || Math.hypot(...b.w) > 0.06;
  });
}
