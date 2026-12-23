'use client';
import Link from 'next/link';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { TOYS } from '@/lib/arcade/quests';
import { GAMES, type GameId } from '@/lib/arcade/rounds';
import type { Finished } from '@/lib/server/arcade';
import { sounds } from '@/lib/sounds';
import { Gl } from '../gl';
import { Check } from '../icons';
import { Piece } from '../pieces';
import { Pip } from '../pip';
import { Confetti, Roll } from '../win';
import { Chest } from './chest';
import { Quests } from './quests';
import { Toy } from './solid';

const time = (ms: number) =>
  `${Math.floor(ms / 60_000)}:${String(Math.round(ms / 1000) % 60).padStart(2, '0')}`;
/** Days worth making a fuss about. */
const BIG = [3, 7, 14, 30, 50, 100, 200, 365];

type Step = 'score' | 'streak' | 'quests' | 'chest';

/** What a finished game earned, one screen at a time. */
export function Finish({
  game,
  daily,
  right,
  total,
  combo,
  ms,
  again,
}: {
  game: GameId;
  daily?: boolean;
  right: number;
  total: number;
  combo: number;
  ms: number;
  again: () => void;
}) {
  const [got, setGot] = useState<Finished>();
  const [failed, setFailed] = useState(false);
  const [at, setAt] = useState(0);
  const sent = useRef(false);
  const took = useRef(ms);
  useEffect(() => {
    // Saved once, even when React runs effects twice in development.
    if (sent.current) return;
    sent.current = true;
    sounds.win();
    fetch('/api/games', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ game, right, combo, ms: Math.min(3_600_000, took.current) }),
    })
      .then((r) => (r.ok ? r.json() : Promise.reject(r)))
      .then((f: Finished) => {
        setGot(f);
        dispatchEvent(new CustomEvent('outloud:streak', { detail: f.streak }));
      })
      .catch(() => setFailed(true));
  }, [game, right, combo]);

  const steps: Step[] = ['score'];
  if (got?.grew) steps.push('streak');
  if (got && got.toy !== undefined) steps.push('quests', 'chest');
  else if (got?.quests.some((q, i) => q.at !== got.before[i]?.at)) steps.push('quests');
  const step = steps[at] ?? 'score';
  const more = at < steps.length - 1;
  const [opened, setOpened] = useState(false);

  const buttons = (
    <div className="mt-8 flex flex-wrap justify-center gap-3">
      {more ? (
        <button
          type="button"
          className="btn btn-pip h-13 min-w-56 rounded-2xl px-9 text-base"
          onClick={() => setAt(at + 1)}
        >
          Continue
        </button>
      ) : step === 'chest' && !opened ? null : (
        <>
          <button
            type="button"
            className="btn btn-pip h-13 rounded-2xl px-9 text-base"
            onClick={again}
          >
            {daily ? 'Another mix' : 'Play again'}
          </button>
          <Link href="/games" className="btn btn-quiet h-13 rounded-2xl px-7 text-base">
            All little games
          </Link>
        </>
      )}
    </div>
  );

  const screens: Record<Step, () => ReactNode> = {
    score: () => (
      <>
        {right === total && <Confetti />}
        <Pip
          mood={right === total ? 'proud' : right > total / 2 ? 'happy' : 'caring'}
          className="mx-auto size-56 sm:size-64"
        />
        <h1 className="mt-2 text-[clamp(2.8rem,8vw,4.6rem)] leading-[0.88] font-extrabold tracking-[-0.04em]">
          {right === total
            ? 'Not one mistake!'
            : right > total / 2
              ? `${GAMES[game].name}: done`
              : 'That was a hard one'}
        </h1>
        <div className="mx-auto mt-8 grid w-full max-w-lg grid-cols-3 gap-3">
          <Fact at={0} label="Points" color="bg-pip text-white">
            {got ? <Roll value={got.points} /> : failed ? '–' : ' '}
          </Fact>
          <Fact at={1} label="Right first time" color="bg-sky text-ink">
            {right}
            <span className="opacity-50">/{total}</span>
          </Fact>
          <Fact at={2} label="Time" color="bg-ink text-white">
            {time(took.current)}
          </Fact>
        </div>
        {failed && (
          <p className="mt-5 text-soft">
            These points couldn't be saved. Check your connection before the next game.
          </p>
        )}
      </>
    ),
    streak: () => <Streak got={got as Finished} />,
    quests: () => (
      <>
        <h1 className="text-[clamp(2.6rem,7vw,4rem)] leading-[0.9] font-extrabold tracking-[-0.04em]">
          {got?.toy !== undefined ? 'All three quests!' : "Today's quests"}
        </h1>
        <div className="mx-auto mt-8 w-full max-w-md text-left">
          <Quests quests={got?.quests ?? []} before={got?.before} />
        </div>
      </>
    ),
    chest: () => {
      const [piece, name] = TOYS[got?.toy ?? 0] ?? TOYS[0] ?? ['coin', ''];
      return (
        <>
          <h1 className="text-[clamp(2.6rem,7vw,4rem)] leading-[0.9] font-extrabold tracking-[-0.04em]">
            {opened ? name : 'Tap to open it'}
          </h1>
          <Chest onOpen={() => setOpened(true)}>
            <Toy name={piece} className="spin w-36" thick={2.4} />
          </Chest>
          {opened && (
            <p className="arrive text-lg text-soft">
              It's on your shelf now. Tomorrow's chest has a different one.
            </p>
          )}
        </>
      );
    },
  };
  return (
    <main
      key={step}
      className="round-in mx-auto grid min-h-svh max-w-2xl content-center px-4 py-8 text-center"
    >
      {screens[step]()}
      {buttons}
    </main>
  );
}

/** One number, on a card that turns over when it is its turn. */
function Fact({
  at,
  label,
  color,
  children,
}: {
  at: number;
  label: string;
  color: string;
  children: ReactNode;
}) {
  const [up, setUp] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setUp(true), 450 + at * 260);
    return () => clearTimeout(t);
  }, [at]);
  return (
    <div className="flip h-32 rounded-[1.4rem]" data-up={up || undefined}>
      <div className="flip-in rounded-[1.4rem]">
        <span className="border-2 border-line bg-panel">
          <span className="text-3xl text-faint">?</span>
        </span>
        <span className={`up content-center gap-1 ${color}`}>
          <span className="font-display text-4xl font-extrabold tracking-[-0.04em] tabular-nums">
            {children}
          </span>
          <span className="text-[13px] opacity-80">{label}</span>
        </span>
      </div>
    </div>
  );
}

const letter = new Intl.DateTimeFormat('en', { weekday: 'narrow', timeZone: 'UTC' });
/** What Pip has to say about it. */
function brag(days: number, big: boolean) {
  if (days === 1) return "Day one! I'll keep this warm until tomorrow.";
  if (big) return `${days} days! I'm telling absolutely everyone.`;
  return [
    "Keep it up! I'm off to show this to the stack.",
    'Look at it go. I hardly have to blow on it.',
    'Still burning. You make this look easy.',
  ][days % 3];
}

function Streak({ got }: { got: Finished }) {
  const big = BIG.includes(got.streak);
  const next = BIG.find((d) => d > got.streak);
  useEffect(() => {
    if (big) sounds.chest();
    else sounds.right(got.streak);
  }, [big, got.streak]);
  return (
    <>
      {big && <Confetti />}
      <p className="hug-say rise relative mx-auto max-w-[22rem] rounded-2xl border-2 border-line px-5 py-3 text-[1.05rem] font-medium [--i:6]">
        {brag(got.streak, big)}
      </p>
      <div className="scene relative mx-auto mt-3 h-60 w-72">
        {big &&
          [0, 1, 2].map((i) => (
            <span key={i} className="wave-ring inset-10!" style={{ ['--i' as string]: i }} />
          ))}
        <Gl
          className="absolute -top-8 -left-20 h-[17.500rem] w-[21rem]"
          load={async () => (await import('@/lib/gl/flame-scene')).flame(got.streak, big)}
        >
          <span className="ignite absolute bottom-0 left-20 block [transform-style:preserve-3d]">
            <span
              className="flicker block [transform-style:preserve-3d]"
              // A longer streak burns a little bigger.
              style={{ width: `${Math.min(14, 11 + Math.log2(got.streak + 1) * 0.5)}rem` }}
            >
              <Toy name="flame" className="sway w-full" thick={3} />
            </span>
          </span>
        </Gl>
        {/* Pip runs in and hugs it. */}
        <span className="hug absolute right-0 -bottom-3 block">
          <Pip mood={big ? 'proud' : 'happy'} look={-0.8} className="size-44" />
        </span>
      </div>
      <h1 className="mt-4 text-streak">
        <span className="block text-[clamp(6rem,24vw,8rem)] leading-[0.8] font-extrabold tracking-normal">
          <Roll value={got.streak} />
        </span>
        <span className="mt-2 block text-[clamp(1.7rem,5vw,2.3rem)] leading-none font-extrabold tracking-[-0.03em]">
          day streak{big ? '!' : ''}
        </span>
      </h1>
      <ol className="mx-auto mt-7 flex w-full max-w-md justify-between rounded-[1.4rem] border-2 border-line px-5 py-4">
        {got.week.map((d, i) => (
          <li key={d.day} className="grid justify-items-center gap-2">
            <span
              className={`font-semibold ${i === got.week.length - 1 ? 'text-streak' : 'text-soft'}`}
            >
              {letter.format(new Date(d.day))}
            </span>
            <span
              className={`grid size-8 place-items-center rounded-full sm:size-9 ${d.active ? 'bg-[#ff9d1f] text-white' : d.saved ? 'bg-sky' : 'bg-raised'} ${i === got.week.length - 1 ? 'stamp' : ''}`}
            >
              {d.active && <Check className="size-5 [stroke-width:3.500]" />}
              {d.saved && <Piece name="shield" className="size-5" />}
              <span className="sr-only">
                {d.active ? 'practised' : d.saved ? 'saved by a shield' : 'missed'}
              </span>
            </span>
          </li>
        ))}
      </ol>
      {next && (
        <p className="mt-4 text-soft">
          {next - got.streak} more {next - got.streak === 1 ? 'day' : 'days'} to {next}
          {got.shields > 0 &&
            `. ${got.shields} ${got.shields === 1 ? 'shield' : 'shields'} in case you miss one`}
          .
        </p>
      )}
    </>
  );
}
