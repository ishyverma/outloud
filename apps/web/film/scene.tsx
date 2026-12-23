import { type CSSProperties, Fragment, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { Piece, type PieceName } from '../components/pieces';
import { PipArt } from '../components/pip-art';
import { FACES, type Face, type Mood } from '../lib/moods';
import { pose, type STILL } from '../lib/pip';
import { AT, FPS, LENGTH } from './timeline.mjs';

const W = innerWidth;
const H = innerHeight;
const shape = W > H * 1.2 ? 'wide' : H > W * 1.2 ? 'tall' : 'square';
const by = <T,>(wide: T, square: T, tall: T): T => ({ wide, square, tall })[shape];

const clamp = (n: number) => Math.min(1, Math.max(0, n));
/** Progress of something that starts at `from` and lasts `long` seconds, easing out. */
const out = (t: number, from: number, long = 0.6) => 1 - (1 - clamp((t - from) / long)) ** 4;
/** The same, with a small overshoot. */
const pop = (t: number, from: number, quick = 1) => {
  const x = Math.max(0, t - from) * quick;
  return x === 0 ? 0 : 1 - Math.exp(-7 * x) * Math.cos(11 * x);
};

const INK = '#060b3a';
const PIP = '#2f62ff';
const POSTER =
  'radial-gradient(ellipse 60% 85% at 72% 45%, #a9c4ff 0%, transparent 70%), linear-gradient(112deg, #1f45dd 8%, #3f70fb 48%, #86aaff 100%)';
const display: CSSProperties = {
  fontFamily: 'Bricolage',
  fontWeight: 800,
  letterSpacing: '-0.045em',
};

// Pip is one character through the whole film, so its springs run once from start to end.
const MOODS: [at: number, mood: Mood][] = [
  [0, 'sleepy'],
  [AT.jump - 0.35, 'surprised'],
  [AT.jump + 0.2, 'cheer'],
  [AT.card, 'curious'],
  [AT.pick + 0.1, 'proud'],
  [AT.stuck, 'curious'],
  [AT.say, 'listening'],
  [AT.reply, 'happy'],
  [AT.reply + 1.1, 'curious'],
  [AT.end, 'wave'],
];
/** Where Pip stands: middle, feet and size in pixels. */
const PLACES: [at: number, x: number, y: number, size: number][] = [
  [0, W / 2, by(1010, 960, 1420), by(430, 400, 470)],
  [AT.jump, by(1490, 760, 540), by(1120, 1130, 1960), by(900, 680, 1120)],
  [AT.card, by(1560, 540, 540), by(1130, 505, 950), by(740, 500, 700)],
  [AT.stuck, by(520, 300, 540), by(1110, 1150, 1960), by(860, 640, 1000)],
  [AT.end, by(960, 540, 540), by(1150, 1130, 1960), by(720, 680, 1060)],
];

type Frame = { face: Face; extra: typeof STILL; x: number; y: number; size: number };
function track(level: number[]): Frame[] {
  const keys = Object.keys(FACES.calm) as (keyof Face)[];
  const at: Face = { ...FACES.sleepy };
  const speed = Object.fromEntries(keys.map((k) => [k, 0])) as unknown as Face;
  const spot = { x: PLACES[0]?.[1] ?? 0, y: PLACES[0]?.[2] ?? 0, size: PLACES[0]?.[3] ?? 0 };
  const going = { x: 0, y: 0, size: 0 };
  let squash = 0;
  let squashing = 0;
  let mood: Mood = 'sleepy';
  let place = 0;
  const bars: [number, number, number] = [0.4, 0.8, 0.5];
  const frames: Frame[] = [];
  const dt = 1 / (FPS * 2);
  for (let i = 0; i < LENGTH * FPS * 2; i++) {
    const t = i * dt;
    const want = MOODS.findLast((m) => t >= m[0])?.[1] ?? 'calm';
    if (want !== mood) squashing -= want === 'surprised' || want === 'proud' ? 2.6 : 1.2;
    mood = want;
    for (const k of keys) {
      speed[k] += (170 * (FACES[mood][k] - at[k]) - 17 * speed[k]) * dt;
      at[k] += speed[k] * dt;
    }
    const n = PLACES.findLastIndex((p) => t >= p[0]);
    if (n !== place) squashing -= 3;
    place = n;
    const [, x, y, size] = PLACES[n] ?? [0, 0, 0, 0];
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
    const since = t - (PLACES[n]?.[0] ?? 0);
    const jump = n && since < 0.62 ? Math.sin((since / 0.62) * Math.PI) * H * 0.12 : 0;
    const blink = [1.2, 5.0, 7.6, 11.4, 12.9, 15.4, 18.2].some((b) => t > b && t < b + 0.13);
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

const Box = ({ children, ...style }: { children?: ReactNode } & CSSProperties) => (
  <div style={{ position: 'absolute', ...style }}>{children}</div>
);
/** A colour that opens up as a circle from one point. */
const Wipe = ({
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
      clipPath={`circle(${out(t, from, 0.9) * Math.hypot(W, H)}px at ${x}px ${y}px)`}
    />
  );

type Spot = [PieceName, x: number, y: number, size: number, tilt: number];
const BURST: Spot[] = by<Spot[]>(
  [
    ['coin', 0.93, 0.13, 130, 12],
    ['stack', 0.56, 0.1, 150, -10],
    ['tree', 0.95, 0.52, 150, 14],
    ['star', 0.7, 0.07, 95, -8],
    ['hash', 0.51, 0.85, 120, 14],
    ['bolt', 0.36, 0.11, 95, 10],
    ['braces', 0.3, 0.9, 120, -12],
    ['window', 0.94, 0.86, 140, -8],
    ['bubble', 0.06, 0.88, 120, 8],
  ],
  [
    ['coin', 0.9, 0.09, 110, 12],
    ['stack', 0.72, 0.13, 115, -10],
    ['tree', 0.1, 0.72, 125, 14],
    ['star', 0.9, 0.42, 85, -8],
    ['hash', 0.3, 0.83, 105, 14],
    ['bolt', 0.36, 0.63, 80, 10],
    ['braces', 0.1, 0.92, 105, -12],
  ],
  [
    ['coin', 0.88, 0.1, 140, 12],
    ['stack', 0.13, 0.5, 150, -10],
    ['tree', 0.87, 0.46, 160, 14],
    ['star', 0.62, 0.08, 100, -8],
    ['hash', 0.1, 0.66, 130, 14],
    ['bolt', 0.9, 0.62, 110, 10],
    ['braces', 0.12, 0.88, 130, -12],
    ['bubble', 0.9, 0.9, 130, 8],
  ],
);
/** Around the name at the end. */
const LAST: Spot[] = by<Spot[]>(
  [
    ['coin', 0.86, 0.2, 130, 12],
    ['stack', 0.13, 0.22, 150, -10],
    ['tree', 0.9, 0.62, 150, 14],
    ['star', 0.23, 0.55, 95, -8],
    ['hash', 0.09, 0.8, 120, 14],
    ['bolt', 0.77, 0.86, 95, 10],
  ],
  [
    ['coin', 0.88, 0.6, 105, 12],
    ['stack', 0.12, 0.58, 115, -10],
    ['tree', 0.9, 0.88, 120, 14],
    ['hash', 0.1, 0.87, 100, 14],
  ],
  [
    ['coin', 0.85, 0.09, 140, 12],
    ['stack', 0.15, 0.1, 150, -10],
    ['tree', 0.86, 0.43, 160, 14],
    ['star', 0.5, 0.07, 100, -8],
    ['hash', 0.13, 0.45, 130, 14],
  ],
);
function Burst({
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

function Quiet({ t }: { t: number }) {
  const words = ['Practising', 'alone', 'is', 'quiet.'];
  const gone = out(t, AT.jump - 0.1, 0.35);
  return (
    <Box
      left={0}
      right={0}
      top={by(190, 210, 520)}
      textAlign="center"
      color="#7382ad"
      fontSize={by(112, 96, 118)}
      lineHeight={1}
      opacity={1 - gone}
      {...display}
    >
      {words.map((w, i) => {
        const p = out(t, 0.4 + i * 0.22, 0.7);
        return (
          <Fragment key={w}>
            <span
              style={{
                display: 'inline-block',
                margin: '0 0.12em',
                opacity: p,
                filter: `blur(${(1 - p) * 6}px)`,
                transform: `translateY(${(1 - p) * 26}px)`,
              }}
            >
              {w}
            </span>
            {shape !== 'wide' && i === 1 && <br />}
          </Fragment>
        );
      })}
    </Box>
  );
}

function LoudType({ t }: { t: number }) {
  if (t < AT.jump + 0.2) return null;
  const leave = out(t, AT.card - 0.15, 0.45);
  const small = out(t, AT.jump + 0.3, 0.6);
  const size = by(420, 320, 400);
  return (
    <Box
      left={by(120, 70, 80)}
      top={by(215, 80, 270)}
      color="#fff"
      opacity={1 - leave}
      transform={`translateY(${-leave * 120}px)`}
      {...display}
    >
      <div
        style={{
          fontSize: by(116, 92, 128),
          lineHeight: 1,
          opacity: small,
          transform: `translateY(${(1 - small) * 40}px)`,
        }}
      >
        So we made it
      </div>
      <div style={{ display: 'flex', alignItems: 'flex-end', fontSize: size, lineHeight: 0.86 }}>
        {['l', 'o', 'u', 'd', '!'].map((c, i) => {
          const p = pop(t, AT.loud + i * 0.055, 0.85);
          // After landing, the letters keep moving like the bars on a sound meter.
          const beat = 1 + Math.max(0, Math.sin(t * 9 - i * 0.9)) * 0.05 * clamp(t - AT.loud - 0.6);
          return (
            <span
              key={c}
              style={{
                display: 'inline-block',
                transformOrigin: '50% 92%',
                opacity: clamp(p * 3),
                transform: `scale(${0.7 + 0.3 * p}, ${(0.2 + 0.8 * p) * beat})`,
              }}
            >
              {c === 'o' ? (
                <span
                  style={{
                    display: 'block',
                    width: size * 0.56,
                    height: size * 0.56,
                    margin: `0 ${size * 0.03}px ${size * 0.05}px`,
                    padding: size * 0.035,
                    borderRadius: size,
                    background: '#fff',
                  }}
                >
                  <Piece name="speaker" />
                </span>
              ) : (
                c
              )}
            </span>
          );
        })}
      </div>
    </Box>
  );
}

const text: CSSProperties = { fontFamily: 'Geist', fontWeight: 500 };
function Duel({ t }: { t: number }) {
  if (t < AT.card || t > AT.stuck + 0.8) return null;
  const p = pop(t, AT.card + 0.05, 0.62);
  const w = by(1040, 960, 940);
  const picked = t >= AT.pick;
  const hit = pop(t, AT.pick, 1.1);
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
      left={by(130, 60, 70)}
      top={by(140, 410, 820)}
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
        {side('You', picked ? 6 : 5, AT.pick, PIP)}
        <span style={{ fontSize: 60, fontVariantNumeric: 'tabular-nums', ...display }}>
          0:{String(Math.max(0, 9 - Math.floor(t - AT.card))).padStart(2, '0')}
        </span>
        {side('Rohan', t >= AT.rival ? 5 : 4, AT.rival, '#c4709b', true)}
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

function Talk({ t, level }: { t: number; level: number }) {
  if (t < AT.stuck || t > AT.end + 0.9) return null;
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
  const mine = 'A hash map, maybe?';
  return (
    <Box
      left={by(860, 400, 80)}
      top={by(210, 90, 250)}
      width={by(940, 620, 920)}
      display="grid"
      gap={by(34, 26, 40)}
      fontSize={by(56, 46, 62)}
      lineHeight={1.2}
      textWrap="balance"
      {...text}
    >
      {bubble(AT.stuck + 0.3, "Stuck? Just tell me what you're thinking.", false)}
      {bubble(
        AT.say,
        <span style={{ display: 'flex', alignItems: 'center', gap: 26 }}>
          <span style={{ display: 'flex', gap: 7, alignItems: 'center', height: 54 }}>
            {[0, 1, 2, 3].map((i) => (
              <span
                key={i}
                style={{
                  width: 9,
                  borderRadius: 9,
                  background: '#7fa1ff',
                  height: t < AT.say + 0.95 ? 16 + Math.abs(Math.sin(t * 13 + i * 1.3)) * 38 : 14,
                }}
              />
            ))}
          </span>
          {/* The words arrive the way speech does, a few letters at a time. */}
          <span>
            {mine.slice(0, Math.round(clamp((t - AT.say) / 0.85) * mine.length))}
            <span style={{ opacity: 0 }}>
              {mine.slice(Math.round(clamp((t - AT.say) / 0.85) * mine.length))}
            </span>
          </span>
        </span>,
        true,
      )}
      {bubble(AT.reply + 0.05, 'Yes! And what would you keep in it?', false)}
      <span hidden>{level}</span>
    </Box>
  );
}

function End({ t }: { t: number }) {
  if (t < AT.end) return null;
  const p = pop(t, AT.end + 0.25, 0.8);
  const q = out(t, AT.end + 0.65, 0.7);
  return (
    <Box left={0} right={0} top={by(90, 100, 330)} textAlign="center" color="#fff">
      <div
        style={{
          fontSize: by(290, 240, 270),
          lineHeight: 0.95,
          transform: `scale(${0.6 + 0.4 * p})`,
          opacity: clamp(p * 2),
          ...display,
        }}
      >
        Outloud
      </div>
      <div
        style={{
          marginTop: 22,
          fontSize: by(54, 44, 52),
          opacity: q,
          transform: `translateY(${(1 - q) * 24}px)`,
          ...text,
        }}
      >
        {shape === 'tall' ? (
          <>
            Learn data structures
            <br />
            and algorithms as a game. Free.
          </>
        ) : (
          'Data structures and algorithms, as a game. Free.'
        )}
      </div>
    </Box>
  );
}

function Film({ t, frames, level }: { t: number; frames: Frame[]; level: number[] }) {
  const n = Math.min(frames.length - 1, Math.round(t * FPS));
  const f = frames[n];
  if (!f) return null;
  const mid = f.y - f.size * 0.5;
  const pip = (
    <Box left={f.x - f.size / 2} top={f.y - f.size * 0.9} width={f.size} height={f.size}>
      <PipArt id="pip" mic={t > AT.jump && t < AT.card + 0.1} at={pose(f.face, f.extra)} />
    </Box>
  );
  const blue = t < AT.stuck + 0.9;
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: '#e6eeff' }}>
      <Quiet t={t} />
      {blue && <Wipe t={t} from={AT.jump} x={f.x} y={mid} bg={POSTER} />}
      {t < AT.card + 0.7 && (
        <div style={{ opacity: 1 - out(t, AT.card, 0.6) }}>
          <Burst spots={BURST} t={t} from={AT.loud} x={PLACES[1]?.[1] ?? 0} y={H * 0.7} />
        </div>
      )}
      <LoudType t={t} />
      <Wipe t={t} from={AT.stuck} x={PLACES[3]?.[1] ?? 0} y={H * 0.75} bg="#c5d8ff" />
      <Wipe t={t} from={AT.end} x={W / 2} y={H * 0.8} bg={POSTER} />
      {t >= AT.end && <Burst spots={LAST} t={t} from={AT.end + 0.35} x={W / 2} y={H * 0.75} />}
      <End t={t} />
      {pip}
      <div style={{ opacity: 1 - out(t, AT.stuck - 0.05, 0.35) }}>
        <Duel t={t} />
      </div>
      <div style={{ opacity: 1 - out(t, AT.end - 0.05, 0.3) }}>
        <Talk t={t} level={level[n] ?? 0} />
      </div>
    </div>
  );
}

const root = createRoot(document.getElementById('film') as HTMLElement);
let frames: Frame[] = [];
let level: number[] = [];
Object.assign(window, {
  load: (l: number[]) => {
    level = l;
    frames = track(l);
  },
  seek: (t: number) => flushSync(() => root.render(<Film t={t} frames={frames} level={level} />)),
});
