import { type CSSProperties, Fragment, type ReactNode } from 'react';
import { Piece, type PieceName } from '../components/pieces';
import { FACES, type Face, type Mood } from '../lib/moods';
import type { STILL } from '../lib/pip';

/** Both films run at the same speed. */
export const FPS = 60;
export const W = innerWidth;
export const H = innerHeight;
export const shape = W > H * 1.2 ? 'wide' : H > W * 1.2 ? 'tall' : 'square';
export const by = <T,>(wide: T, square: T, tall: T): T => ({ wide, square, tall })[shape];

export const clamp = (n: number) => Math.min(1, Math.max(0, n));
/** Progress of something that starts at `from` and lasts `long` seconds, easing out. */
export const out = (t: number, from: number, long = 0.6) => 1 - (1 - clamp((t - from) / long)) ** 4;
/** The same, with a small overshoot. */
export const pop = (t: number, from: number, quick = 1) => {
  const x = Math.max(0, t - from) * quick;
  return x === 0 ? 0 : 1 - Math.exp(-7 * x) * Math.cos(11 * x);
};

export const INK = '#060b3a';
export const PIP = '#2f62ff';
export const POSTER =
  'radial-gradient(ellipse 60% 85% at 72% 45%, #a9c4ff 0%, transparent 70%), linear-gradient(112deg, #1f45dd 8%, #3f70fb 48%, #86aaff 100%)';
export const display: CSSProperties = {
  fontFamily: 'Bricolage',
  fontWeight: 800,
  letterSpacing: '-0.045em',
};
export const text: CSSProperties = { fontFamily: 'Geist', fontWeight: 500 };

export type Frame = { face: Face; extra: typeof STILL; x: number; y: number; size: number };
/** How Pip feels and where it stands, from each moment on. */
export interface Part {
  length: number;
  moods: [at: number, mood: Mood][];
  /** The middle, the feet and the size, in pixels. */
  places: [at: number, x: number, y: number, size: number][];
  blinks: number[];
}
/** Pip is one character through a whole film, so its springs run once from start to end. */
export function track(level: number[], { length, moods, places, blinks }: Part): Frame[] {
  const keys = Object.keys(FACES.calm) as (keyof Face)[];
  const at: Face = { ...FACES[moods[0]?.[1] ?? 'calm'] };
  const speed = Object.fromEntries(keys.map((k) => [k, 0])) as unknown as Face;
  const spot = { x: places[0]?.[1] ?? 0, y: places[0]?.[2] ?? 0, size: places[0]?.[3] ?? 0 };
  const going = { x: 0, y: 0, size: 0 };
  let squash = 0;
  let squashing = 0;
  let mood: Mood = moods[0]?.[1] ?? 'calm';
  let place = 0;
  const bars: [number, number, number] = [0.4, 0.8, 0.5];
  const frames: Frame[] = [];
  const dt = 1 / (FPS * 2);
  for (let i = 0; i < length * FPS * 2; i++) {
    const t = i * dt;
    const want = moods.findLast((m) => t >= m[0])?.[1] ?? 'calm';
    if (want !== mood) squashing -= want === 'surprised' || want === 'proud' ? 2.6 : 1.2;
    mood = want;
    for (const k of keys) {
      speed[k] += (170 * (FACES[mood][k] - at[k]) - 17 * speed[k]) * dt;
      at[k] += speed[k] * dt;
    }
    const n = places.findLastIndex((p) => t >= p[0]);
    if (n !== place) squashing -= 3;
    place = n;
    const [, x, y, size] = places[n] ?? [0, 0, 0, 0];
    for (const [k, goal] of [
      ['x', x],
      ['y', y],
      ['size', size],
    ] as const) {
      going[k] += (95 * (goal - spot[k]) - 15 * going[k]) * dt;
      spot[k] += going[k] * dt;
    }
    squashing += (-280 * squash - 13 * squashing) * dt;
    squash += squashing * dt;
    const loud = level[Math.floor(i / 2)] ?? 0;
    const voice = Math.max(loud, mood === 'cheer' ? 0.3 : 0);
    for (const b of [0, 1, 2] as const) {
      const goal =
        voice > 0.04
          ? 0.15 + voice * (0.55 + 0.45 * Math.sin(t * 17 + b * 2.1))
          : [0.4, 0.8, 0.5][b];
      bars[b] += ((goal ?? 0) - bars[b]) * dt * 18;
    }
    if (i % 2) continue;
    // Every move between two places is a jump.
    const since = t - (places[n]?.[0] ?? 0);
    const jump = n && since < 0.62 ? Math.sin((since / 0.62) * Math.PI) * innerHeight * 0.12 : 0;
    const blink = blinks.some((b) => t > b && t < b + 0.13);
    frames.push({
      face: { ...at },
      extra: {
        blink: blink ? 0.02 : 1,
        talk: loud,
        hop: mood === 'proud' ? Math.abs(Math.sin(t * 6)) * 0.13 : 0,
        breathe: Math.sin(t * 1.8),
        squash,
        wave: mood === 'wave' || mood === 'cheer' ? Math.sin(t * 9) * 0.24 : 0,
        bars: [...bars],
      },
      x: spot.x,
      y: spot.y - jump,
      size: spot.size,
    });
  }
  return frames;
}

export const Box = ({ children, ...style }: { children?: ReactNode } & CSSProperties) => (
  <div style={{ position: 'absolute', ...style }}>{children}</div>
);
/** A colour that opens up as a circle from one point. */
export const Wipe = ({
  t,
  from,
  x,
  y,
  bg,
}: {
  t: number;
  from: number;
  x: number;
  y: number;
  bg: string;
}) =>
  t < from ? null : (
    <Box
      inset={0}
      background={bg}
      clipPath={`circle(${out(t, from, 0.9) * Math.hypot(innerWidth, innerHeight)}px at ${x}px ${y}px)`}
    />
  );
export type Spot = [PieceName, x: number, y: number, size: number, tilt: number];
/** Pieces thrown from one point. They land where `spots` says. */
export function Burst({
  t,
  from,
  x,
  y,
  spots,
}: {
  t: number;
  from: number;
  x: number;
  y: number;
  spots: Spot[];
}) {
  if (t < from) return null;
  return spots.map(([name, px, py, size, tilt], i) => {
    const p = pop(t, from + (i % 4) * 0.045, 0.75);
    const far = clamp(p);
    // They leave together, high, and drift a little once they arrive.
    const lift = Math.sin(clamp((t - from) / 0.7) * Math.PI) * H * 0.07;
    const drift = Math.sin(t * 1.6 + i * 1.7) * 7;
    return (
      <Box
        key={name}
        left={x + (px * W - x) * p - size / 2}
        top={y + (py * H - y) * p - size / 2 - lift + drift}
        width={size}
        height={size}
        transform={`scale(${0.3 + far * 0.7}) perspective(600px) rotateY(${(1 - far) * 540}deg) rotate(${tilt + drift * 0.6}deg)`}
      >
        <Piece name={name} />
      </Box>
    );
  });
}

/** Two people and one question. `rival` and `pick` are when each of them scores. */
export function Duel({
  t,
  from,
  rival,
  pick,
  at,
}: {
  t: number;
  from: number;
  rival: number;
  pick: number;
  at: [x: number, y: number, w: number];
}) {
  const p = pop(t, from + 0.05, 0.62);
  const [x, y, w] = at;
  const picked = t >= pick;
  const hit = pop(t, pick, 1.1);
  const side = (name: string, score: number, changed: number, colour: string, right?: boolean) => {
    const beat = Math.sin(clamp((t - changed) / 0.3) * Math.PI) * 0.25;
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 20,
          flexDirection: right ? 'row-reverse' : 'row',
        }}
      >
        <span
          style={{
            width: 76,
            height: 76,
            borderRadius: 99,
            background: colour,
            color: '#fff',
            display: 'grid',
            placeItems: 'center',
            fontSize: 34,
          }}
        >
          {name[0]}
        </span>
        <span style={{ fontSize: 34 }}>{name}</span>
        <span style={{ fontSize: 76, transform: `scale(${1 + beat})`, ...display }}>{score}</span>
      </div>
    );
  };
  return (
    <Box
      left={x}
      top={y}
      width={w}
      padding={44}
      borderRadius={56}
      background="#fff"
      color={INK}
      boxShadow="0 40px 120px rgb(6 11 58 / .35)"
      transform={`translateY(${(1 - p) * H}px) rotate(${(1 - p) * 5}deg)`}
      {...text}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        {side('You', picked ? 6 : 5, pick, PIP)}
        <span style={{ fontSize: 60, fontVariantNumeric: 'tabular-nums', ...display }}>
          0:{String(Math.max(0, 9 - Math.floor(t - from))).padStart(2, '0')}
        </span>
        {side('Rohan', t >= rival ? 5 : 4, rival, '#c4709b', true)}
      </div>
      <p
        style={{
          margin: '36px 0',
          padding: '34px 38px',
          borderRadius: 36,
          background: '#eef3ff',
          fontSize: by(43, 39, 41),
          lineHeight: 1.35,
        }}
      >
        Longest run of days in a row with at most k rainy days.
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, fontSize: 38 }}>
        {['Sliding window', 'Heaps', 'Backtracking', 'Tries'].map((o, i) => {
          const on = i === 0 && picked;
          return (
            <span
              key={o}
              style={{
                padding: '28px 32px',
                borderRadius: 30,
                border: `3px solid ${on ? PIP : '#dbe3f7'}`,
                background: on ? PIP : '#fff',
                color: on ? '#fff' : INK,
                opacity: picked && !on ? 0.45 : 1,
                transform: on ? `scale(${1 + Math.sin(clamp(hit) * Math.PI) * 0.06})` : undefined,
              }}
            >
              {o}
            </span>
          );
        })}
      </div>
    </Box>
  );
}

/** What was said, as chat. The words of a learner arrive the way speech does. */
export function Talk({
  t,
  lines,
  at,
}: {
  t: number;
  lines: { from: number; words: string; mine?: boolean }[];
  at: [x: number, y: number, w: number];
}) {
  const bubble = (from: number, children: ReactNode, mine: boolean) => {
    if (t < from) return null;
    const p = pop(t, from, 0.9);
    return (
      <div
        style={{
          justifySelf: mine ? 'end' : 'start',
          padding: '30px 42px',
          borderRadius: 44,
          background: mine ? INK : '#fff',
          color: mine ? '#fff' : INK,
          transformOrigin: mine ? '100% 100%' : '0% 100%',
          transform: `scale(${0.6 + 0.4 * p})`,
          opacity: clamp(p * 2),
        }}
      >
        {children}
      </div>
    );
  };
  const spoken = (from: number, words: string) => (
    <span style={{ display: 'flex', alignItems: 'center', gap: 26 }}>
      <span style={{ display: 'flex', gap: 7, alignItems: 'center', height: 54 }}>
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            style={{
              width: 9,
              borderRadius: 9,
              background: '#7fa1ff',
              height: t < from + 0.95 ? 16 + Math.abs(Math.sin(t * 13 + i * 1.3)) * 38 : 14,
            }}
          />
        ))}
      </span>
      {/* The words arrive the way speech does, a few letters at a time. */}
      <span>
        {words.slice(0, Math.round(clamp((t - from) / 0.85) * words.length))}
        <span style={{ opacity: 0 }}>
          {words.slice(Math.round(clamp((t - from) / 0.85) * words.length))}
        </span>
      </span>
    </span>
  );
  const [x, y, w] = at;
  return (
    <Box
      left={x}
      top={y}
      width={w}
      display="grid"
      gap={by(34, 26, 40)}
      fontSize={by(56, 46, 62)}
      lineHeight={1.2}
      textWrap="balance"
      {...text}
    >
      {lines.map((l) => (
        <Fragment key={l.words}>
          {bubble(l.from, l.mine ? spoken(l.from, l.words) : l.words, Boolean(l.mine))}
        </Fragment>
      ))}
    </Box>
  );
}
