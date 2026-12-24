'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GAMES, type GameId, type Round, roundsFor } from '@/lib/arcade/rounds';
import type { Mood } from '@/lib/moods';
import { sounds } from '@/lib/sounds';
import { Mute, Sound } from '../icons';
import { Leave } from '../leave';
import { Piece } from '../pieces';
import { Pip } from '../pip';
import { Prose } from '../prose';
import { Finish } from './finish';
import {
  BugRound,
  FindRound,
  MatchRound,
  OrderRound,
  RaceRound,
  StackRound,
  WalkRound,
} from './rounds';

/** What to do, in as few words as possible. */
const TODO: Record<Round['kind'], string> = {
  match: 'Match the pairs',
  bug: 'Tap the broken line',
  order: 'Put it in order',
  find: 'Find the number',
  stack: 'Push or pop?',
  walk: 'Visit every node',
  race: 'How fast is it?',
};
function ask(r: Round): string {
  if (r.kind === 'match') return `${r.ask}.`;
  if (r.kind === 'bug')
    return `It should do this: ${r.bug.goal.charAt(0).toLowerCase()}${r.bug.goal.slice(1)}`;
  if (r.kind === 'order') return r.program.goal;
  if (r.kind === 'find') return 'The cards are sorted. You get four flips.';
  if (r.kind === 'stack') return 'An opening bracket goes on the tower. What does each one do?';
  if (r.kind === 'race') return 'As n grows, how fast does the work grow?';
  return {
    level: 'Breadth first: level by level, left to right.',
    pre: 'Depth first: the node, then its left side, then its right.',
    in: 'In order: the left side, the node, then the right side.',
  }[r.how];
}

const CHEERS = ['Yes!', 'You got it', 'Exactly', 'Nice', 'Spot on', 'Clean'];

export function Play({ game, seed, daily }: { game: GameId; seed: number; daily?: boolean }) {
  const [run, setRun] = useState(seed);
  return (
    // Rounds slide in from the side, and a phone shouldn't scroll to meet them.
    <div className="overflow-x-clip">
      <Run
        key={run}
        game={game}
        seed={run}
        daily={daily && run === seed}
        again={() => setRun(Math.floor(Math.random() * 2 ** 31))}
      />
    </div>
  );
}

function Run({
  game,
  seed,
  daily,
  again,
}: {
  game: GameId;
  seed: number;
  daily?: boolean;
  again: () => void;
}) {
  const rounds = useMemo(() => roundsFor(game, seed), [game, seed]);
  /** Rounds still to play. Missed ones come back once, at the end. */
  const [queue, setQueue] = useState(() => rounds.map((round) => ({ round, again: false })));
  const [at, setAt] = useState(0);
  const [verdict, setVerdict] = useState<{ right: boolean; note?: string }>();
  const [firsts, setFirsts] = useState<boolean[]>([]);
  const [combo, setCombo] = useState(0);
  const [best, setBest] = useState(0);
  const [settled, setSettled] = useState(0);
  const [quiet, setQuiet] = useState(false);
  const started = useRef(Date.now());
  const next = useRef<HTMLButtonElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const now = queue[at];

  useEffect(() => sounds.start(), []);
  useEffect(() => setQuiet(Boolean(localStorage.getItem('outloud:quiet'))), []);
  useEffect(() => {
    if (!verdict) return;
    next.current?.focus({ preventScroll: true });
    // On a short screen the panel would cover the answer, so move the answer up.
    const [asked, panel] = [area.current, sheet.current];
    if (!asked || !panel) return;
    const [a, room] = [asked.getBoundingClientRect(), innerHeight - panel.offsetHeight - 16];
    const by = Math.min(a.bottom - room, a.top - 12);
    if (by > 0)
      scrollBy({
        top: by,
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      });
  }, [verdict]);

  const done = useCallback(
    (right: boolean, note?: string) => {
      const entry = queue[at];
      if (!entry) return;
      setVerdict({ right, note });
      const run = right ? combo + 1 : 0;
      setCombo(run);
      setBest((b) => Math.max(b, run));
      if (right) sounds.right(run);
      if (right && [3, 5, 8].includes(run)) setTimeout(sounds.combo, 420);
      else sounds.wrong();
      if (!entry.again) setFirsts((f) => [...f, right]);
      if (right || entry.again) setSettled((s) => s + 1);
      else setQueue((q) => [...q, { round: entry.round, again: true }]);
    },
    [at, combo, queue],
  );

  if (!now)
    return (
      <Finish
        game={game}
        daily={daily}
        right={firsts.filter(Boolean).length}
        total={rounds.length}
        combo={best}
        ms={Date.now() - started.current}
        again={again}
      />
    );

  const { round } = now;
  const mood: Mood = !verdict
    ? round.kind === 'walk' || round.kind === 'race'
      ? 'thinking'
      : 'curious'
    : verdict.right
      ? combo >= 3
        ? 'proud'
        : 'happy'
      : 'caring';
  return (
    <main className="mx-auto max-w-2xl px-4 pt-5 pb-56 sm:px-6 sm:pt-8">
      <div className="flex items-center gap-4">
        <Leave to="/games" begun={at > 0 || Boolean(verdict)} left={rounds.length - settled} />
        <div
          className="gauge h-[1.150rem]! flex-1"
          data-fire={combo >= 3 || undefined}
          role="progressbar"
          aria-label="Progress"
          aria-valuenow={settled}
          aria-valuemin={0}
          aria-valuemax={rounds.length}
        >
          <span
            className="gauge-fill"
            style={{ ['--at' as string]: Math.max(0.05, settled / rounds.length) }}
          />
          {combo >= 3 &&
            [0, 1, 2, 3, 4].map((i) => (
              <i
                key={i}
                className="spark"
                aria-hidden="true"
                style={{
                  ['--i' as string]: i,
                  ['--at' as string]: settled / rounds.length,
                }}
              />
            ))}
        </div>
        <span
          className={`flex w-12 items-center gap-1 font-display text-xl font-extrabold tabular-nums transition-opacity ${combo > 1 ? '' : 'opacity-25'}`}
        >
          <Piece name="flame" className={`size-6 ${combo > 1 ? '' : 'grayscale'}`} />
          <span key={combo} className="score-pop">
            {combo}
          </span>
          <span className="sr-only">right in a row</span>
        </span>
        <button
          type="button"
          className="link -m-2 p-2"
          aria-label={quiet ? 'Turn sound on' : 'Turn sound off'}
          onClick={() => {
            if (quiet) localStorage.removeItem('outloud:quiet');
            else localStorage.setItem('outloud:quiet', '1');
            setQuiet(!quiet);
          }}
        >
          {quiet ? <Mute className="size-5" /> : <Sound className="size-5" />}
        </button>
      </div>

      <h1 className="sr-only">{GAMES[game].name}</h1>
      <h2 key={round.key} className="arrive mt-6 text-[1.75rem] font-extrabold sm:text-[2.1rem]">
        {TODO[round.kind]}
      </h2>
      <div className="mt-1 flex items-end gap-2">
        <Pip mood={mood} className="-ml-3 size-28 sm:size-32" />
        <div className="say say-line relative mb-7 rounded-2xl border-2 border-line bg-bg px-4 py-3">
          {now.again && (
            <p className="mb-0.5 text-[13px] font-semibold text-pip-text">
              This one got away. Once more.
            </p>
          )}
          <p key={round.key} className="arrive text-[1.02rem] leading-snug font-medium">
            {ask(round)}
          </p>
        </div>
      </div>

      <div ref={area} key={`${round.key}-${now.again}`} className="round-in mt-3">
        {round.kind === 'match' && <MatchRound round={round} done={done} />}
        {round.kind === 'bug' && <BugRound round={round} done={done} />}
        {round.kind === 'order' && <OrderRound round={round} done={done} />}
        {round.kind === 'find' && <FindRound round={round} done={done} />}
        {round.kind === 'stack' && <StackRound round={round} done={done} />}
        {round.kind === 'walk' && <WalkRound round={round} done={done} />}
        {round.kind === 'race' && <RaceRound round={round} done={done} />}
      </div>

      {verdict?.right && (combo === 3 || combo === 5 || combo === 8) && (
        <div key={combo} className="dash" aria-hidden="true">
          <div className="mx-auto flex max-w-xl -rotate-2 items-center gap-4 bg-ink px-8 py-1 text-white sm:rounded-3xl">
            <Pip still mood="proud" className="-my-6 size-32" />
            <span className="font-display text-[clamp(2rem,7vw,3.2rem)] leading-none font-extrabold tracking-[-0.04em]">
              {combo} in a row!
            </span>
          </div>
        </div>
      )}

      {verdict && (
        <div
          ref={sheet}
          className={`verdict ${verdict.right ? 'bg-sky text-ink' : 'bg-bad-tint text-text'}`}
        >
          <div
            role="status"
            className="mx-auto flex max-w-2xl flex-wrap items-center gap-x-6 gap-y-3 px-5 py-5 sm:px-6"
          >
            <div className="min-w-0 flex-1 basis-72">
              <p
                className={`font-display text-2xl font-extrabold tracking-[-0.03em] ${verdict.right ? '' : 'text-bad'}`}
              >
                {verdict.right
                  ? CHEERS[(at + combo) % CHEERS.length]
                  : (verdict.note ?? 'Not quite')}
              </p>
              <div className="mt-0.5 [&_code]:bg-black/8">
                <Prose>{round.why}</Prose>
              </div>
            </div>
            <button
              ref={next}
              type="button"
              className="btn btn-pip h-13 rounded-2xl px-9 text-base max-sm:w-full"
              onClick={() => {
                setVerdict(undefined);
                setAt(at + 1);
                scrollTo({ top: 0 });
              }}
            >
              Continue
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
