'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { TOYS } from '@/lib/arcade/quests';
import { GAMES, type GameId } from '@/lib/arcade/rounds';
import type { Finished } from '@/lib/server/arcade';
import { sounds } from '@/lib/sounds';
import { BIG_DAYS, goalsFrom } from '@/lib/wins';
import { Goal } from '../goal';
import { Piece } from '../pieces';
import { Pip } from '../pip';
import { StreakMoment } from '../streak-moment';
import { Confetti } from '../win';
import { Chest } from './chest';
import { Facts } from './facts';
import { Quests } from './quests';
import { Toy } from './solid';

const time = (ms: number) =>
  `${Math.floor(ms / 60_000)}:${String(Math.round(ms / 1000) % 60).padStart(2, '0')}`;
type Step = 'score' | 'streak' | 'goal' | 'quests' | 'chest';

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
  const router = useRouter();
  const [got, setGot] = useState<Finished>();
  const [failed, setFailed] = useState(false);
  const [at, setAt] = useState(0);
  const sent = useRef(false);
  const took = useRef(ms);
  useEffect(() => {
    // Saved once, even when React runs effects twice in development.
    if (sent.current) return;
    sent.current = true;
    if (right === total) sounds.perfect();
    else sounds.win();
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
  }, [game, right, combo, total]);

  const steps: Step[] = ['score'];
  if (got?.grew) {
    steps.push('streak');
    // Asked once at the start, and again each time a goal is reached.
    if ((!got.goal || got.goal <= got.streak) && goalsFrom(got.streak).length) steps.push('goal');
  }
  if (got && got.toy !== undefined) steps.push('quests', 'chest');
  else if (got?.quests.some((q, i) => q.at !== got.before[i]?.at)) steps.push('quests');
  const step = steps[at] ?? 'score';
  const more = at < steps.length - 1;
  const [opened, setOpened] = useState(false);
  const [burned, setBurned] = useState(false);
  const forward = () => setAt((n) => Math.min(steps.length - 1, n + 1));
  const big = Boolean(got && (BIG_DAYS.includes(got.streak) || got.goal === got.streak));

  // The streak gets the stage to itself until it is over, and the goal has its own buttons.
  const buttons = (
    <div
      className={`relative mt-8 flex flex-wrap justify-center gap-3 ${step === 'goal' ? 'hidden' : ''} ${step === 'streak' && !burned ? 'invisible' : 'arrive'}`}
    >
      {more ? (
        <button
          type="button"
          className="btn btn-pip h-13 min-w-56 rounded-2xl px-9 text-base"
          onClick={forward}
        >
          {step === 'score' && got ? 'Collect points' : 'Continue'}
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
        <h1 className="mt-2 text-[clamp(2.6rem,8vw,4.2rem)] leading-[0.9] font-extrabold tracking-[-0.04em] text-streak">
          {right === total
            ? 'Not one mistake!'
            : right > total / 2
              ? `${GAMES[game].name} done!`
              : 'You got through it!'}
        </h1>
        <Facts
          facts={[
            {
              label: 'Points',
              icon: <Piece name="bolt" className="size-6" />,
              value: got?.points ?? right * 2,
              show: (n) => `+${n}`,
              color: '#ff9a0a',
            },
            {
              label:
                right === total
                  ? 'Perfect'
                  : right / total >= 0.75
                    ? 'Sharp'
                    : right / total >= 0.5
                      ? 'Good'
                      : 'Learning',
              icon: <Piece name="star" className="size-6" />,
              value: Math.round((100 * right) / total),
              show: (n) => `${n}%`,
              color: '#2f62ff',
            },
            {
              // A minute a round is a steady pace, and half of that is quick.
              label: took.current < total * 15_000 ? 'Quick' : 'Steady',
              icon: <Piece name="coin" className="size-6" />,
              value: took.current,
              show: time,
              color: '#7a5cff',
            },
          ]}
        />
        {failed && (
          <p className="mt-5 text-soft">
            These points couldn't be saved. Check your connection before the next game.
          </p>
        )}
      </>
    ),
    streak: () =>
      got && (
        <StreakMoment
          days={got.streak}
          big={big}
          week={got.week}
          words={ahead(got)}
          say={brag(got.streak, got.goal, big)}
          onEnd={() => setBurned(true)}
        />
      ),
    goal: () => (
      <Goal streak={got?.streak ?? 1} onDone={() => (more ? forward() : router.push('/streak'))} />
    ),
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

/** What Pip has to say about it. */
function brag(days: number, goal: number | undefined, big: boolean) {
  if (goal === days) return `You said ${days} days. You did ${days} days!`;
  if (days === 1) return 'Day one! I will keep this warm.';
  if (BIG_DAYS.includes(days + 1)) return `Tomorrow makes ${days + 1}. Let's go!`;
  if (big) return `${days} days! I'm telling everyone.`;
  return ['Look at it go.', 'Still burning!', 'You make this look easy.', 'Hot, hot, hot.'][
    days % 4
  ] as string;
}
/** The line under the week: always the next good thing, never a threat. */
function ahead({ streak, goal, shields }: Finished) {
  if (goal && goal > streak)
    return `${goal - streak} more ${goal - streak === 1 ? 'day' : 'days'} to your goal of ${goal}.`;
  const next = BIG_DAYS.find((d) => d > streak);
  const safe = shields
    ? ` ${shields} ${shields === 1 ? 'shield is' : 'shields are'} ready if you miss one.`
    : '';
  return next ? `${next - streak} more to ${next}.${safe}` : `What a run.${safe}`;
}
