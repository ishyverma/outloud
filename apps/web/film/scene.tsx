import { Fragment } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { Piece } from '../components/pieces';
import { PipArt } from '../components/pip-art';
import type { Mood } from '../lib/moods';
import { pose } from '../lib/pip';
import {
  Box,
  Burst,
  by,
  clamp,
  Duel,
  display,
  FPS,
  type Frame,
  H,
  out,
  POSTER,
  pop,
  type Spot,
  shape,
  Talk,
  text,
  track,
  W,
  Wipe,
} from './parts';
import { AT, LENGTH } from './timeline.mjs';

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
const SAID = [
  { from: AT.stuck + 0.3, words: "Stuck? Just tell me what you're thinking." },
  { from: AT.say, words: 'A hash map, maybe?', mine: true },
  { from: AT.reply + 0.05, words: 'Yes! And what would you keep in it?' },
];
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

function Film({ t, frames }: { t: number; frames: Frame[] }) {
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
        {t >= AT.card && t <= AT.stuck + 0.8 && (
          <Duel
            t={t}
            from={AT.card}
            rival={AT.rival}
            pick={AT.pick}
            at={by<[number, number, number]>([130, 140, 1040], [60, 410, 960], [70, 820, 940])}
          />
        )}
      </div>
      <div style={{ opacity: 1 - out(t, AT.end - 0.05, 0.3) }}>
        {t >= AT.stuck && t <= AT.end + 0.9 && (
          <Talk
            t={t}
            lines={SAID}
            at={by<[number, number, number]>([860, 210, 940], [400, 90, 620], [80, 250, 920])}
          />
        )}
      </div>
    </div>
  );
}

const root = createRoot(document.getElementById('film') as HTMLElement);
let frames: Frame[] = [];
Object.assign(window, {
  load: (l: number[]) => {
    frames = track(l, {
      length: LENGTH,
      moods: MOODS,
      places: PLACES,
      blinks: [1.2, 5.0, 7.6, 11.4, 12.9, 15.4, 18.2],
    });
  },
  seek: (t: number) => flushSync(() => root.render(<Film t={t} frames={frames} />)),
});
