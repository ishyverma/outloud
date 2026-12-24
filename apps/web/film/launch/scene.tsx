import type { ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { LeagueBadge } from '../../components/league';
import { Logo } from '../../components/logo';
import { Piece } from '../../components/pieces';
import { PipArt } from '../../components/pip-art';
import { leagueOf } from '../../lib/game';
import type { Mood } from '../../lib/moods';
import { pose } from '../../lib/pip';
import {
  Box,
  Burst,
  by,
  clamp,
  Duel,
  display,
  type Frame,
  H,
  INK,
  out,
  PIP,
  POSTER,
  pop,
  type Spot,
  Talk,
  text,
  track,
  W,
  Wipe,
} from '../parts';
import { AT, LENGTH, LEVELS } from './timeline.mjs';

const ORANGE = '#ff8a00';
const GOLD = '#ffc531';
type Three = [number, number, number];
const three = (wide: Three, tall: Three): Three => by(wide, wide, tall);

/** What each level looks like: its colours and its words. */
const LOOK: Record<string, { bg: string; dark?: boolean; words: string[] }> = {
  path: { bg: POSTER, words: ['Follow', 'the path'] },
  games: { bg: '#e6eeff', dark: true, words: ['Seven', 'tiny games'] },
  duel: { bg: INK, words: ['Race', 'a real', 'person'] },
  code: { bg: '#c5d8ff', dark: true, words: ['Write', 'real code'] },
  talk: { bg: POSTER, words: [] },
  interview: { bg: INK, words: ['Mock', 'interviews'] },
  streak: { bg: '#f4f4f6', dark: true, words: ['Keep', 'the flame'] },
  chest: { bg: POSTER, words: ['Open', 'the chest'] },
  table: { bg: GOLD, dark: true, words: ['Climb', 'the table'] },
};
const level = (id: string) => LEVELS.find((l) => l.id === id) ?? { id, from: 0, to: 0 };

/* ---------------------------------------------------------------- the phone */

const PHONE = by(
  { x: 1450, y: 44, w: 458 },
  { x: 1450, y: 44, w: 458 },
  { x: 540, y: 566, w: 606 },
);
const PHONE_H = (PHONE.w * 844) / 390;

/** How many frames each clip has, and when in it the learner gets it right. */
const GAMES: [clip: string, from: number, right: number, hit: number, frames: number][] = [
  ['game0-match', 8, 8.6, 59, 98],
  ['game2-race', 9, 9.5, 14, 56],
  ['game3-order', 10, 10.6, 34, 73],
  ['game4-bug', 11, 11.5, 14, 56],
  ['game5-stack', 12, 12.6, 29, 68],
  ['game6-find', 13, 13.3, 29, 68],
  ['game1-walk', 13.5, 13.75, 39, 78],
];
/** Which picture of which recording is on the phone at a moment. */
function screen(t: number): [clip: string, frame: number, of: number] | undefined {
  if (t < 8.3 && t < level('path').to) return ['path', (t - 4) * 33, 135];
  if (t < level('games').to + 0.3) {
    const g = GAMES.findLast((x) => t >= x[1]);
    if (!g) return;
    const [clip, , right, hit, frames] = g;
    return [clip, hit + (t - right) * (t < right ? 60 : 40), frames];
  }
  const c = level('code');
  if (t >= c.from && t < c.to + 0.3)
    return ['code', 71 + (t - AT.accepted) * (t < AT.accepted ? 28.5 : 30), 192];
  const s = level('streak');
  if (t >= s.from && t < s.to) return ['streak', (t - s.from) * 30, 150];
  if (t >= s.to && t < 36.35) return ['quests', (t - s.to) * 48, 66];
  if (t < level('chest').to + 0.3 && t >= 36.35) return ['chest', 28 + (t - AT.open) * 30, 128];
}

function Phone({ t }: { t: number }) {
  // It comes in once and stays while the levels that use it follow each other.
  const stays: [number, number][] = [
    [level('path').from, level('games').to],
    [level('code').from, level('code').to],
    [level('streak').from, level('chest').to],
  ];
  const stay = stays.find(([a, b]) => t >= a && t < b + 0.3);
  const now = screen(t);
  if (!stay || !now) return null;
  const [from, to] = stay;
  const p = pop(t, from, 0.75);
  const gone = clamp((t - to) / 0.28) ** 2;
  // A small bump each time the screen changes.
  const cut = [...GAMES.map((g) => g[1]), 36.35].findLast((c) => t >= c) ?? 0;
  const bump = cut > from ? Math.sin(clamp((t - cut) / 0.26) * Math.PI) * 0.025 : 0;
  const [clip, at, frames] = now;
  const n = Math.max(0, Math.min(frames - 1, Math.floor(at)));
  const edge = PHONE.w * 0.026;
  return (
    <Box
      left={PHONE.x - PHONE.w / 2 - edge}
      top={PHONE.y - edge}
      width={PHONE.w + edge * 2}
      height={PHONE_H + edge * 2}
      padding={edge}
      borderRadius={PHONE.w * 0.155}
      background="#0a0e2c"
      boxShadow="0 50px 120px rgb(6 11 58 / .4)"
      transform={`translateY(${(1 - p) * H}px) translateX(${-gone * W}px) rotate(${(1 - p) * 9 - gone * 14}deg) scale(${1 + bump})`}
    >
      <div
        style={{
          width: PHONE.w,
          height: PHONE_H,
          borderRadius: PHONE.w * 0.13,
          overflow: 'hidden',
          background: '#fff',
        }}
      >
        <img
          alt=""
          src={`clips/${clip}/${String(n).padStart(3, '0')}.jpg`}
          style={{ display: 'block', width: '100%' }}
        />
      </div>
    </Box>
  );
}

/* ----------------------------------------------------------------- the score */

/** The bar at the top: which level this is, how far along, and the points so far. */
function Score({ t, dark }: { t: number; dark?: boolean }) {
  if (t < AT.play + 0.2 || t > AT.end + 0.1) return null;
  const p = pop(t, AT.play + 0.2, 0.8);
  const done = LEVELS.filter((l) => t >= l.to - 0.35);
  const last = done.at(-1);
  const filled = LEVELS.reduce((sum, l) => sum + pop(t, l.to - 0.35, 1.2), 0) / LEVELS.length;
  const points = LEVELS.reduce((sum, l) => sum + out(t, l.to - 0.1, 0.35) * 10, 0);
  const n = Math.min(LEVELS.length, LEVELS.filter((l) => t >= l.from).length);
  const color = dark ? INK : '#fff';
  const width = by(960, 960, 920);
  const hit = last ? t - (last.to - 0.35) : 9;
  const kick = Math.sin(clamp((hit - 0.25) / 0.28) * Math.PI);
  const tall = by(34, 34, 40);
  return (
    <Box
      left={by(120, 120, 80)}
      top={by(66, 66, 112)}
      width={width}
      display="flex"
      alignItems="center"
      gap={26}
      color={color}
      fontSize={by(40, 40, 46)}
      transform={`translateY(${(1 - p) * -200}px)`}
      {...display}
      letterSpacing="-0.02em"
    >
      <span style={{ whiteSpace: 'nowrap' }}>Level {n}</span>
      <span
        style={{
          position: 'relative',
          flex: 1,
          height: tall,
          borderRadius: tall,
          background: dark ? 'rgb(6 11 58 / .14)' : 'rgb(255 255 255 / .26)',
        }}
      >
        <span
          style={{
            position: 'absolute',
            inset: 0,
            right: 'auto',
            width: `${Math.max(5, Math.min(1, filled) * 100)}%`,
            borderRadius: tall,
            background: 'linear-gradient(#ffd45e, #ffab12)',
            boxShadow: `0 0 ${kick * 46}px rgb(255 190 40 / .95)`,
          }}
        >
          <span
            style={{
              position: 'absolute',
              left: tall * 0.5,
              right: tall * 0.5,
              top: tall * 0.22,
              height: tall * 0.2,
              borderRadius: 9,
              background: 'rgb(255 255 255 / .55)',
            }}
          />
        </span>
        {hit >= 0 && hit < 0.75 && (
          <span
            style={{
              position: 'absolute',
              left: `${(done.length / LEVELS.length) * 100}%`,
              top: tall + 10,
              transform: `translate(-60%, ${(1 - out(hit, 0, 0.4)) * 70}px) scale(${0.6 + 0.4 * pop(hit, 0, 1.2)})`,
              opacity: clamp(hit * 9) * (1 - clamp((hit - 0.5) / 0.25)),
              color: dark ? '#c96f00' : GOLD,
              fontSize: by(58, 58, 66),
            }}
          >
            +10
          </span>
        )}
      </span>
      <span
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          minWidth: by(120, 120, 140),
          transform: `scale(${1 + kick * 0.22})`,
        }}
      >
        <span style={{ width: by(46, 46, 54), height: by(46, 46, 54) }}>
          <Piece name="bolt" />
        </span>
        {Math.round(points)}
      </span>
    </Box>
  );
}

/** Two big lines. Every letter jumps up from behind the line. */
function Words({ t, id }: { t: number; id: string }) {
  const { from, to } = level(id);
  const look = LOOK[id];
  if (!look || t < from || t > to + 0.3) return null;
  const gone = clamp((t - to) / 0.24) ** 2;
  let n = 0;
  return (
    <Box
      left={by(116, 116, 0)}
      top={by(168, 168, 208)}
      width={by(1100, 1100, W)}
      textAlign={by('left', 'left', 'center')}
      color={look.dark ? INK : '#fff'}
      fontSize={look.words.length > 2 ? by(172, 172, 158) : by(196, 196, 158)}
      lineHeight={0.92}
      transform={`translateX(${-gone * W * 0.6}px)`}
      opacity={1 - gone}
      {...display}
    >
      {look.words.map((line) => (
        <div key={line} style={{ whiteSpace: 'pre' }}>
          {[...line].map((c, i) => {
            const p = pop(t, from + 0.12 + n++ * 0.022, 0.95);
            return (
              <span
                key={`${c}${i}`}
                style={{
                  display: 'inline-block',
                  transformOrigin: '50% 100%',
                  opacity: clamp(p * 4),
                  transform: `translateY(${(1 - p) * 110}px) scaleY(${0.5 + 0.5 * p})`,
                }}
              >
                {c === ' ' ? '\u00a0' : c}
              </span>
            );
          })}
        </div>
      ))}
    </Box>
  );
}

/** Chunky labels, like the buttons on the site. */
function Chips({
  t,
  from,
  to,
  names,
  at,
}: {
  t: number;
  from: number;
  to: number;
  names: string[];
  at: Three;
}) {
  if (t < from || t > to + 0.25) return null;
  const [x, y, w] = at;
  const gone = clamp((t - to) / 0.2);
  return (
    <Box
      left={x}
      top={y}
      width={w}
      display="flex"
      flexWrap="wrap"
      justifyContent={by('flex-start', 'flex-start', 'center')}
      gap={18}
      opacity={1 - gone}
      fontSize={by(40, 40, 42)}
      {...text}
    >
      {names.map((name, i) => {
        const p = pop(t, from + i * 0.09, 1);
        return (
          <span
            key={name}
            style={{
              padding: '16px 30px 18px',
              borderRadius: 26,
              background: '#fff',
              color: INK,
              boxShadow: '0 7px 0 rgb(6 11 58 / .22)',
              transform: `scale(${p}) rotate(${(1 - p) * -12}deg)`,
            }}
          >
            {name}
          </span>
        );
      })}
    </Box>
  );
}

/* ----------------------------------------------------------------- the start */

/** The way everyone else does it: a long grey list. It falls apart when Pip wakes up. */
function List({ t }: { t: number }) {
  if (t > AT.play + 0.9) return null;
  const rowH = by(96, 96, 118);
  const top = by(-40, -40, 600);
  const scroll = t < AT.wake ? t * 46 : AT.wake * 46;
  return (
    <>
      {Array.from({ length: by(13, 13, 14) }, (_, i) => {
        const fall = Math.max(0, t - AT.wake - 0.12 - ((i * 7) % 5) * 0.045);
        const spin = (((i * 37) % 11) - 5) * 9 * fall;
        const side = (((i * 53) % 9) - 4) * 60 * fall;
        const shake = t > AT.wake - 0.12 && !fall ? Math.sin(t * 90 + i) * 5 : 0;
        return (
          <Box
            key={i}
            left={by(900, 900, 80) + side + shake}
            top={top + i * rowH - scroll + fall * fall * 2100 - fall * 420}
            width={by(900, 900, 920)}
            height={rowH - 16}
            display="flex"
            alignItems="center"
            gap={28}
            padding="0 34px"
            borderRadius={14}
            background="#f3f4f7"
            border="2px solid #d5d9e4"
            color="#9aa1b5"
            fontSize={by(34, 34, 42)}
            transform={`rotate(${spin}deg)`}
            {...text}
          >
            <span style={{ width: 34, height: 34, borderRadius: 8, border: '3px solid #c3c9d8' }} />
            Problem {214 + i}
            <span style={{ marginLeft: 'auto' }}>{['Medium', 'Hard', 'Medium'][i % 3]}</span>
          </Box>
        );
      })}
    </>
  );
}
function Bored({ t }: { t: number }) {
  if (t > AT.play + 0.5) return null;
  const old = out(t, 0.25, 0.6) * (1 - out(t, AT.wake - 0.05, 0.25));
  const p = pop(t, AT.wake + 0.12, 0.9);
  const line = (words: ReactNode, color: string, opacity: number, transform: string) => (
    <Box
      left={by(120, 120, 0)}
      top={by(140, 140, 170)}
      width={by(760, 760, W)}
      textAlign={by('left', 'left', 'center')}
      color={color}
      fontSize={by(148, 148, 146)}
      lineHeight={0.94}
      opacity={opacity}
      transform={transform}
      transformOrigin={by('0% 100%', '0% 100%', '50% 100%')}
      {...display}
    >
      {words}
    </Box>
  );
  return (
    <>
      {line(
        <>
          500 more
          <br />
          problems?
        </>,
        '#8c94ab',
        old,
        `translateY(${(1 - out(t, 0.25, 0.6)) * 30}px)`,
      )}
      {t > AT.wake + 0.1 &&
        line(
          <>
            No way.
            <br />
            Let's play!
          </>,
          PIP,
          clamp(p * 3),
          `scale(${0.6 + 0.4 * p}) rotate(${(1 - p) * -6}deg)`,
        )}
    </>
  );
}

/* ------------------------------------------------------- interviews and table */

const REPORT: [string, number][] = [
  ['Problem solving', 4],
  ['Code', 3],
  ['Communication', 4],
  ['Testing', 2],
];
function Report({ t }: { t: number }) {
  const { from, to } = level('interview');
  if (t < from || t > to + 0.3) return null;
  const p = pop(t, from + 0.75, 0.75);
  const gone = clamp((t - to) / 0.24) ** 2;
  return (
    <Box
      left={by(1080, 1080, 90)}
      top={by(190, 190, 610)}
      width={by(720, 720, 900)}
      padding={by('44px 48px 52px', '44px 48px 52px', '52px 58px 62px')}
      borderRadius={56}
      background="#fff"
      color={INK}
      boxShadow="0 40px 120px rgb(0 0 0 / .45)"
      transform={`translateY(${(1 - p) * H}px) translateX(${-gone * W}px) rotate(${(1 - p) * 6 + 1.5 * by(1, 1, 0)}deg)`}
      {...text}
    >
      <div style={{ fontSize: by(64, 64, 78), ...display }}>Your honest report</div>
      {REPORT.map(([name, score], i) => {
        const at = from + 1.15 + i * 0.14;
        return (
          <div key={name} style={{ marginTop: by(30, 30, 38), fontSize: by(38, 38, 46) }}>
            {name}
            <div style={{ display: 'flex', gap: 12, marginTop: 14 }}>
              {[1, 2, 3, 4].map((n) => (
                <span
                  key={n}
                  style={{
                    flex: 1,
                    height: by(24, 24, 30),
                    borderRadius: 20,
                    background:
                      n <= score && t > at + n * 0.07 ? (score > 2 ? PIP : GOLD) : '#e6eaf5',
                    transform: `scaleY(${1 + Math.sin(clamp((t - at - n * 0.07) / 0.25) * Math.PI) * 0.6})`,
                  }}
                />
              ))}
            </div>
          </div>
        );
      })}
    </Box>
  );
}

const PEOPLE: [name: string, rating: number, colour: string][] = [
  ['Aarav', 1655, '#0f9d76'],
  ['Diya', 1614, '#b7791f'],
  ['Kabir', 1573, '#8a5cd6'],
  ['Meera', 1532, '#c4709b'],
  ['Rohan', 1491, '#1f8fb7'],
];
function Table({ t }: { t: number }) {
  const { from, to } = level('table');
  if (t < from || t > to + 0.3) return null;
  const p = pop(t, from + 0.05, 0.75);
  const gone = clamp((t - to) / 0.24) ** 2;
  const rowH = by(136, 136, 176);
  // You pass one person on every beat.
  const climbs = [0.95, 1.35, 1.75, 2.15];
  const place = 5 - climbs.reduce((sum, c) => sum + pop(t, from + c, 1.1), 0);
  const won = climbs.filter((c) => t >= from + c).length;
  const rating = Math.round(1478 + climbs.reduce((s, c) => s + out(t, from + c, 0.3) * 36, 0));
  const row = (
    name: string,
    value: number,
    colour: string,
    y: number,
    rank: number,
    me?: boolean,
  ) => (
    <div
      key={name}
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: y * rowH,
        height: rowH - 16,
        display: 'flex',
        alignItems: 'center',
        gap: 26,
        padding: '0 34px',
        borderRadius: 34,
        background: me ? PIP : '#fff',
        color: me ? '#fff' : INK,
        boxShadow: me ? '0 9px 0 #1a3dc4, 0 26px 50px rgb(6 11 58 / .3)' : '0 9px 0 #d9a21c',
        zIndex: me ? 2 : 1,
        transform: me
          ? `scale(${1.05 + Math.sin(clamp((t - from - (climbs[won - 1] ?? 9)) / 0.3) * Math.PI) * 0.04})`
          : undefined,
        fontSize: by(46, 46, 56),
      }}
    >
      <span style={{ width: 60, ...display }}>{rank}</span>
      <span
        style={{
          width: by(76, 76, 92),
          height: by(76, 76, 92),
          borderRadius: 99,
          display: 'grid',
          placeItems: 'center',
          background: me ? '#fff' : colour,
          color: '#fff',
          fontSize: by(34, 34, 42),
        }}
      >
        {me ? (
          <span style={{ width: '78%', height: '78%' }}>
            <Logo />
          </span>
        ) : (
          name[0]
        )}
      </span>
      {name}
      <span
        style={{
          marginLeft: 'auto',
          display: 'flex',
          alignItems: 'center',
          gap: 18,
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        <span style={{ width: 48, height: 54 }}>
          <LeagueBadge name={leagueOf(value).name} />
        </span>
        {value}
      </span>
    </div>
  );
  return (
    <Box
      left={by(1130, 1130, 80)}
      top={by(140, 140, 580)}
      width={by(700, 700, 920)}
      height={rowH * 6}
      transform={`translateY(${(1 - p) * H}px) translateX(${-gone * W}px)`}
      {...text}
    >
      {PEOPLE.map(([name, value, colour], i) => {
        const passed = pop(t, from + (climbs[4 - i] ?? 99), 1.1);
        return row(name, value, colour, i + passed, i + 1 + Math.round(clamp(passed)));
      })}
      {row('You', rating, PIP, place, 6 - won, true)}
    </Box>
  );
}

/* ------------------------------------------------------------------- the end */

const FACTS: [string, string, string][] = [
  ['Problems', '273', '#ff9a0a'],
  ['Tiny games', '7', PIP],
  ['Price', 'Free', '#7a5cff'],
];
const WIDE: Spot[] = [
  ['coin', 0.9, 0.17, 140, 12],
  ['stack', 0.09, 0.2, 150, -10],
  ['tree', 0.92, 0.64, 160, 14],
  ['star', 0.2, 0.58, 95, -8],
  ['hash', 0.08, 0.84, 130, 14],
  ['bolt', 0.78, 0.87, 100, 10],
];
const TALL: Spot[] = [
  ['coin', 0.88, 0.07, 140, 12],
  ['stack', 0.12, 0.08, 150, -10],
  ['tree', 0.9, 0.55, 160, 14],
  ['hash', 0.09, 0.6, 130, 14],
  ['bolt', 0.92, 0.84, 110, 10],
  ['star', 0.08, 0.86, 100, -8],
];
/** What takes the place of the grey list. */
const TOYS: Spot[] = [
  ['coin', 0.56, 0.2, 190, 12],
  ['tree', 0.75, 0.16, 210, 10],
  ['stack', 0.92, 0.3, 210, -10],
  ['bolt', 0.6, 0.55, 170, 10],
  ['bug', 0.78, 0.5, 220, -6],
  ['hash', 0.92, 0.72, 180, 14],
  ['star', 0.63, 0.84, 170, -8],
  ['flame', 0.79, 0.86, 180, 6],
];
const TOYS_TALL: Spot[] = [
  ['coin', 0.15, 0.33, 190, 12],
  ['tree', 0.5, 0.36, 210, 10],
  ['stack', 0.85, 0.34, 210, -10],
  ['bolt', 0.12, 0.54, 170, 10],
  ['hash', 0.89, 0.53, 180, 14],
  ['star', 0.1, 0.76, 170, -8],
  ['flame', 0.9, 0.74, 180, 6],
];
function End({ t }: { t: number }) {
  if (t < AT.end) return null;
  const swap = 44.6;
  const first = pop(t, AT.end + 0.2, 0.9);
  const gone = out(t, swap - 0.15, 0.25);
  const name = pop(t, swap, 0.8);
  const link = pop(t, swap + 0.35, 0.8);
  // The button goes down when the pointer presses it.
  const press = clamp((t - AT.press) / 0.07) * (1 - clamp((t - AT.press - 0.12) / 0.12));
  const near = out(t, swap + 0.55, 0.55);
  return (
    <>
      <Box
        left={0}
        right={0}
        top={by(86, 86, 300)}
        textAlign="center"
        color="#fff"
        opacity={1 - gone}
        transform={`translateY(${-gone * 90}px)`}
      >
        <div
          style={{
            fontSize: by(170, 170, 168),
            lineHeight: 0.92,
            color: GOLD,
            transform: `scale(${0.5 + 0.5 * first})`,
            opacity: clamp(first * 3),
            ...display,
          }}
        >
          Level {by(' ', ' ', '')}
          {by(null, null, <br />)}complete!
        </div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            gap: by(34, 34, 26),
            marginTop: by(46, 46, 64),
          }}
        >
          {FACTS.map(([label, value, colour], i) => {
            const p = pop(t, AT.end + 0.55 + i * 0.25, 0.95);
            const n = Number(value);
            return (
              <div
                key={label}
                style={{
                  width: by(290, 290, 300),
                  padding: 9,
                  borderRadius: 40,
                  background: colour,
                  transform: `translateY(${(1 - p) * -260}px) rotate(${(1 - p) * 10}deg)`,
                  opacity: clamp(p * 4),
                }}
              >
                <div style={{ padding: '8px 0 14px', fontSize: by(36, 36, 38), ...text }}>
                  {label}
                </div>
                <div
                  style={{
                    padding: '26px 0 34px',
                    borderRadius: 32,
                    background: '#fff',
                    color: colour,
                    fontSize: by(96, 96, 100),
                    lineHeight: 1,
                    ...display,
                  }}
                >
                  {Number.isNaN(n) ? value : Math.round(n * out(t, AT.end + 0.65 + i * 0.25, 0.6))}
                </div>
              </div>
            );
          })}
        </div>
      </Box>
      {t >= swap && (
        <Box left={0} right={0} top={by(64, 64, 300)} textAlign="center" color="#fff">
          <div
            style={{
              fontSize: by(270, 270, 262),
              lineHeight: 0.92,
              transform: `scale(${0.6 + 0.4 * name})`,
              opacity: clamp(name * 3),
              ...display,
            }}
          >
            Outloud
          </div>
          <div
            style={{
              marginTop: by(14, 14, 26),
              fontSize: by(50, 50, 56),
              opacity: clamp(name * 2 - 0.6),
              ...text,
            }}
          >
            Learn algorithms like a game.
          </div>
          <div style={{ position: 'relative', display: 'inline-block', marginTop: by(34, 34, 56) }}>
            <div
              style={{
                padding: by('26px 58px 30px', '26px 58px 30px', '34px 52px 38px'),
                borderRadius: 40,
                background: '#fff',
                color: PIP,
                fontSize: by(66, 66, 74),
                lineHeight: 1,
                boxShadow: `0 ${13 * (1 - press)}px 0 #b9ccff`,
                transform: `translateY(${press * 13}px) scale(${0.6 + 0.4 * link})`,
                opacity: clamp(link * 3),
                ...display,
                letterSpacing: '-0.03em',
              }}
            >
              playoutloud.vercel.app
            </div>
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              style={{
                position: 'absolute',
                width: 92,
                height: 92,
                left: '78%',
                top: '52%',
                opacity: clamp((t - swap - 0.5) * 6),
                transform: `translate(${(1 - near) * 420}px, ${(1 - near) * 380}px) scale(${1 - press * 0.14})`,
              }}
            >
              <path
                d="M5 2.500 19.500 12l-6.600 1.300L9.600 20z"
                fill={INK}
                stroke="#fff"
                strokeWidth="1.800"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </Box>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ together */

const MOODS: [at: number, mood: Mood][] = [
  [0, 'sleepy'],
  [AT.wake - 0.3, 'surprised'],
  [AT.wake + 0.35, 'cheer'],
  [4.1, 'wave'],
  [6, 'happy'],
  [8.1, 'curious'],
  [8.7, 'proud'],
  [10, 'happy'],
  [12, 'curious'],
  [13.2, 'proud'],
  [14.1, 'curious'],
  [AT.rival + 0.1, 'surprised'],
  [AT.pick + 0.1, 'proud'],
  [18.1, 'thinking'],
  [AT.accepted + 0.05, 'cheer'],
  [22.1, 'curious'],
  [AT.say, 'listening'],
  [AT.reply, 'happy'],
  [26.8, 'curious'],
  [28.1, 'thinking'],
  [29.6, 'happy'],
  [31.1, 'curious'],
  [32.35, 'surprised'],
  [33, 'proud'],
  [35.1, 'happy'],
  [36.3, 'curious'],
  [AT.open + 0.1, 'surprised'],
  [AT.open + 0.8, 'cheer'],
  [39.1, 'happy'],
  [40, 'proud'],
  [42.2, 'proud'],
  [44.4, 'wave'],
];
const side: Three = three([930, 1160, 590], [178, 1975, 520]);
const PLACES: [at: number, x: number, y: number, size: number][] = [
  [0, ...three([460, 1100, 620], [540, 1930, 800])],
  [AT.play, ...side],
  [14, ...three([440, 1235, 600], [540, 1975, 720])],
  [18, ...side],
  [22, ...three([480, 1150, 900], [540, 1980, 1000])],
  [28, ...three([800, 1285, 740], [540, 2060, 900])],
  [31, ...side],
  [39, ...three([500, 1160, 640], [300, 2060, 560])],
  [42, ...three([960, 1175, 640], [540, 1985, 900])],
];

function Film({ t, frames }: { t: number; frames: Frame[] }) {
  const f = frames[Math.min(frames.length - 1, Math.round(t * 60))];
  if (!f) return null;
  const now = LEVELS.findLast((l) => t >= l.from);
  // The whole room lights up with the flame.
  const lit = level('streak').from + 1.3;
  const dark = now?.id === 'streak' ? t < lit + 0.1 : LOOK[now?.id ?? '']?.dark;
  const over = now && now.id !== 'talk' && now.id !== 'interview' && now.id !== 'duel';
  const pip = (
    <Box left={f.x - f.size / 2} top={f.y - f.size * 0.9} width={f.size} height={f.size}>
      <PipArt
        id="pip"
        glasses={now?.id === 'interview'}
        mic={t > AT.wake + 0.3 && t < AT.play + 0.1}
        at={pose(f.face, f.extra)}
      />
    </Box>
  );
  const duel = level('duel');
  const talk = level('talk');
  const leaving = (to: number) => 1 - out(t, to - 0.05, 0.3);
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: '#e3e6ee' }}>
      <List t={t} />
      <Bored t={t} />
      {t < AT.play + 0.6 && (
        <Burst spots={by(TOYS, TOYS, TOYS_TALL)} t={t} from={AT.wake + 0.72} x={f.x} y={H * 0.75} />
      )}
      {LEVELS.filter((l) => t >= l.from && t < l.to + 1).map((l) => (
        <Wipe
          key={l.id}
          t={t}
          from={l.from}
          x={l.id === 'path' ? W * 0.3 : PHONE.x}
          y={H * 0.7}
          bg={LOOK[l.id]?.bg ?? INK}
        />
      ))}
      {t < 36 && <Wipe t={t} from={lit} x={PHONE.x} y={PHONE.y + PHONE_H * 0.42} bg={ORANGE} />}
      {t >= 35 && t < 36 && (
        <Wipe t={t} from={35} x={PHONE.x} y={H * 0.7} bg={LOOK.chest?.bg ?? POSTER} />
      )}
      {t >= AT.end && <Wipe t={t} from={AT.end} x={W / 2} y={H * 0.8} bg={POSTER} />}
      {t >= AT.end && (
        <Burst spots={by(WIDE, WIDE, TALL)} t={t} from={AT.end + 0.15} x={W / 2} y={H * 0.75} />
      )}
      {LEVELS.map((l) => (
        <Words key={l.id} t={t} id={l.id} />
      ))}
      {!over && pip}
      <Phone t={t} />
      <Chips
        t={t}
        from={18.9}
        to={by(22, 22, 20.2)}
        names={['Python', 'JavaScript', 'C++', 'Java']}
        at={three([120, 560, 640], [540, 1230, 480])}
      />
      <Chips
        t={t}
        from={28.45}
        to={31}
        names={by(['Amazon style', 'Google style', 'Meta style', 'Microsoft style'], [], [])}
        at={three([120, 548, 640], [90, 1700, 900])}
      />
      <Report t={t} />
      <Table t={t} />
      <End t={t} />
      {over && pip}
      {t >= duel.from && t < duel.to + 0.4 && (
        <div style={{ opacity: leaving(duel.to) }}>
          <Duel
            t={t}
            from={duel.from + 0.1}
            rival={AT.rival}
            pick={AT.pick}
            at={three([850, 230, 960], [70, 790, 940])}
          />
        </div>
      )}
      {t >= talk.from && t < talk.to + 0.4 && (
        <div style={{ opacity: leaving(talk.to) }}>
          <Talk
            t={t}
            lines={[
              { from: talk.from + 0.3, words: 'Stuck? Just think out loud.' },
              { from: AT.say, words: 'A hash map, maybe?', mine: true },
              { from: AT.reply + 0.05, words: 'Yes! What would you keep in it?' },
            ]}
            at={three([900, 280, 900], [80, 330, 920])}
          />
        </div>
      )}
      <Score t={t} dark={dark} />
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
      blinks: [
        3.4, 5.2, 7.5, 9.4, 11.7, 15, 17.4, 19.6, 23.6, 26.5, 29.2, 34.3, 36.2, 41.2, 45.2, 47,
      ],
    });
  },
  seek: async (t: number) => {
    flushSync(() => root.render(<Film t={t} frames={frames} />));
    // A picture that isn't ready would show up as an empty phone.
    await Promise.all([...document.images].map((i) => i.decode()));
  },
});
