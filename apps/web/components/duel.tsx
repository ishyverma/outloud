'use client';
import type { PublicProblem, Verdict } from '@outloud/problems/shared';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { botScore, MODES, PATTERN_MS } from '@/lib/game';
import type { DuelView } from '@/lib/server/games';
import { DuelResult } from './duel-result';
import { Pip } from './pip';
import { Avatar } from './player';
import { type Marked, Questions } from './questions';
import { Scoreboard } from './scoreboard';
import { Workspace } from './workspace';

/** The server's time, from the browser's clock and the gap measured when the page loaded. */
function useClock(serverNow: number) {
  const gap = useMemo(() => serverNow - Date.now(), [serverNow]);
  const [now, setNow] = useState(() => Date.now() + gap);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now() + gap), 200);
    return () => clearInterval(t);
  }, [gap]);
  return now;
}

interface Progress {
  passed?: number;
  total?: number;
  status?: string;
}

export function Duel({ view, problem }: { view: DuelView; problem?: PublicProblem }) {
  const router = useRouter();
  const now = useClock(view.now);
  const [theirs, setTheirs] = useState(view.them?.score ?? 0);
  const [mine, setMine] = useState(view.me.score);
  const [them, setThem] = useState<Progress>({
    passed: view.them?.passed,
    total: view.them?.total,
  });
  const refresh = useCallback(() => router.refresh(), [router]);

  useEffect(() => {
    setTheirs(view.them?.score ?? 0);
    setMine(view.me.score);
  }, [view]);

  useEffect(() => {
    if (view.status === 'done') return;
    const live = new EventSource(`/api/live?duel=${view.id}`);
    live.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.type === 'start' || m.type === 'done') refresh();
      if (m.type === 'score' && m.who !== view.me.id) setTheirs(m.score);
      if (m.type === 'progress' && m.who !== view.me.id && m.kind === 'submit')
        setThem((p) => ({
          passed: Math.max(p.passed ?? 0, m.passed),
          total: m.total,
          status: m.status,
        }));
    };
    return () => live.close();
  }, [view.id, view.status, view.me.id, refresh]);

  // When time runs out, or the bot would have finished, ask the server for the result.
  const settleAt = Math.min(
    view.endsAt ?? Infinity,
    view.mode === 'code' && view.bot?.solvesAt != null && view.startsAt
      ? view.startsAt + view.bot.solvesAt
      : Infinity,
  );
  const due = view.status === 'live' && now >= settleAt + 400;
  useEffect(() => {
    if (!due) return;
    refresh();
    const t = setInterval(refresh, 2500);
    return () => clearInterval(t);
  }, [due, refresh]);

  if (view.status === 'waiting') return <WaitingRoom view={view} />;

  const botNow =
    view.bot?.answers && view.startsAt
      ? botScore(view.bot.answers, Math.min(PATTERN_MS, now - view.startsAt)).score
      : undefined;
  const them2 = view.them && { ...view.them, score: botNow ?? theirs };

  if (view.status === 'done' && view.result)
    return (
      <main className="px-4 pt-6 pb-24 sm:px-6">
        <DuelResult
          mode={view.mode}
          result={view.result}
          me={view.me}
          them={them2}
          scores={view.mode === 'pattern' ? [view.me.score, them2?.score ?? 0] : undefined}
          review={view.review}
        />
      </main>
    );

  const starts = view.startsAt ?? now;
  if (now < starts) return <Countdown left={starts - now} view={view} />;

  if (view.mode === 'code' && problem)
    return (
      <Workspace
        key={problem.slug}
        problems={[problem]}
        past={[]}
        duelId={view.id}
        onJudged={(v: Verdict, kind) => {
          if (kind === 'submit' && v.status === 'accepted') refresh();
        }}
        side={
          <CodeSide
            view={view}
            now={now}
            them={them}
            onResign={async () => {
              await fetch(`/api/duels/${view.id}/resign`, { method: 'POST' });
              refresh();
            }}
          />
        }
      />
    );

  return <PatternDuel view={view} now={now} mine={mine} setMine={setMine} them={them2} />;
}

function PatternDuel({
  view,
  now,
  mine,
  setMine,
  them,
}: {
  view: DuelView;
  now: number;
  mine: number;
  setMine: (n: number) => void;
  them?: DuelView['them'];
}) {
  const [at, setAt] = useState(view.mine?.length ?? 0);
  const [pause, setPause] = useState(false);
  const [last, setLast] = useState<boolean>();
  const left = (view.endsAt ?? now) - now;
  const over = left <= 0;
  const answer = async (q: number, pick: string): Promise<Marked | undefined> => {
    const r = await fetch(`/api/duels/${view.id}/answer`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ question: q, pick }),
    });
    if (!r.ok) return;
    const out = await r.json();
    setMine(out.score);
    setLast(out.right);
    setPause(true);
    setTimeout(
      () => {
        setPause(false);
        setAt(q + 1);
      },
      out.right ? 450 : 1250,
    );
    return out;
  };
  return (
    <main className="mx-auto grid max-w-3xl gap-4 px-4 pt-4 pb-20 sm:px-6">
      <Scoreboard me={{ ...view.me, score: mine }} them={them} left={left} total={PATTERN_MS} />
      {over ? (
        <div className="grid justify-items-center py-10 text-center">
          <Pip mood="thinking" className="size-48" />
          <p className="t-shimmer mt-2 text-xl">Adding up the scores</p>
        </div>
      ) : (
        <Questions questions={view.questions ?? []} at={at} locked={pause} answer={answer} />
      )}
      <div className="flex items-center justify-center gap-3">
        <Pip
          still
          mood={last === undefined ? 'curious' : last ? 'happy' : 'caring'}
          className="size-14"
        />
        <p className="text-[13px] text-soft">
          Name the pattern that solves each problem. A wrong answer costs you a second.
        </p>
      </div>
    </main>
  );
}

function CodeSide({
  view,
  now,
  them,
  onResign,
}: {
  view: DuelView;
  now: number;
  them: Progress;
  onResign: () => void;
}) {
  const [sure, setSure] = useState(false);
  const left = (view.endsAt ?? now) - now;
  const total = (view.endsAt ?? 0) - (view.startsAt ?? 0);
  const elapsed = now - (view.startsAt ?? now);
  const bot = view.them?.bot ? view.bot?.solvesAt : undefined;
  // The bot's progress, told the way a person's would be.
  const botLine =
    bot === undefined
      ? undefined
      : bot !== null && elapsed >= bot
        ? 'Accepted'
        : elapsed < (bot ?? total) * 0.3
          ? 'Reading the problem'
          : elapsed < (bot ?? total) * 0.7
            ? 'Writing code'
            : 'Running tests';
  const theirLine =
    botLine ??
    (them.status === 'accepted'
      ? 'Accepted'
      : them.passed !== undefined
        ? `${them.passed} of ${them.total} tests on their last submit`
        : 'Has not submitted yet');
  return (
    <aside className="flex h-full min-h-0 flex-col gap-4">
      <div className="flex items-center gap-4 rounded-[1.5rem] border border-line bg-panel p-4">
        <span className="flex items-center gap-2 text-[13px] text-soft">
          <Avatar name={view.me.name} image={view.me.image} className="size-10 text-[13px]" />
          vs
          {view.them && (
            <Avatar
              name={view.them.name}
              image={view.them.image}
              bot={view.them.bot}
              className="size-10 text-[13px]"
            />
          )}
        </span>
        <span className="ml-auto text-right">
          <span
            role="timer"
            className={`block font-display text-3xl font-extrabold tabular-nums ${left < 60_000 ? 'text-bad' : ''}`}
          >
            {Math.floor(Math.max(0, left) / 60_000)}:
            {String(Math.floor((Math.max(0, left) % 60_000) / 1000)).padStart(2, '0')}
          </span>
          <span className="mt-1 block h-1.5 w-28 overflow-hidden rounded-full bg-raised">
            <span
              className="block h-full origin-left rounded-full bg-pip"
              style={{ transform: `scaleX(${Math.max(0, Math.min(1, left / total))})` }}
            />
          </span>
        </span>
      </div>
      <div className="rounded-[1.5rem] border border-line p-5">
        <p className="text-[13px] text-soft">Your opponent</p>
        <div className="mt-2 flex items-center gap-3">
          {view.them && (
            <Avatar
              name={view.them.name}
              image={view.them.image}
              bot={view.them.bot}
              className="size-12"
            />
          )}
          <div>
            <p className="font-semibold">{view.them?.name}</p>
            <p
              className={`${theirLine === 'Accepted' ? 'font-semibold text-good' : 'text-soft'}`}
              role="status"
            >
              {theirLine}
            </p>
          </div>
        </div>
        {them.total ? (
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-raised">
            <div
              className="h-full rounded-full bg-pip transition-[width] duration-500"
              style={{ width: `${((them.passed ?? 0) / them.total) * 100}%` }}
            />
          </div>
        ) : null}
      </div>
      <div className="mt-auto grid gap-2 text-[13px] text-soft">
        <p>First accepted submission wins. Run checks the examples; Submit runs every test.</p>
        <button
          type="button"
          className={`btn btn-quiet justify-self-start ${sure ? 'text-bad' : ''}`}
          onBlur={() => setSure(false)}
          onClick={() => (sure ? onResign() : setSure(true))}
        >
          {sure ? 'Resign and lose the duel' : 'Resign'}
        </button>
      </div>
    </aside>
  );
}

function Countdown({ left, view }: { left: number; view: DuelView }) {
  const n = Math.ceil(left / 1000);
  return (
    <main className="mx-auto grid max-w-3xl justify-items-center gap-6 px-4 pt-10 pb-24 text-center">
      <p className="text-lg font-medium text-soft">{MODES[view.mode].name}</p>
      <div className="flex items-center gap-5 sm:gap-10">
        <Face name={view.me.name} image={view.me.image} rating={view.me.rating} you />
        <span className="font-display text-2xl font-bold text-soft">vs</span>
        {view.them && (
          <Face
            name={view.them.name}
            image={view.them.image}
            bot={view.them.bot}
            rating={view.them.rating}
          />
        )}
      </div>
      <span
        key={n}
        className="count-pop font-display text-[7rem] leading-none font-extrabold tracking-[-0.04em]"
      >
        {Math.max(1, Math.min(3, n))}
      </span>
    </main>
  );
}

function Face(p: {
  name: string;
  image?: string | null;
  bot?: boolean;
  rating: number;
  you?: boolean;
}) {
  return (
    <div className="grid justify-items-center gap-2">
      <Avatar name={p.name} image={p.image} bot={p.bot} className="size-20 text-2xl sm:size-24" />
      <p className="font-semibold">{p.you ? 'You' : p.name}</p>
      <p className="-mt-2 text-soft tabular-nums">{p.rating}</p>
    </div>
  );
}

function WaitingRoom({ view }: { view: DuelView }) {
  const [copied, setCopied] = useState(false);
  const link = useRef('');
  if (typeof window !== 'undefined') link.current = `${location.origin}/join/${view.invite}`;
  return (
    <main className="mx-auto grid max-w-xl justify-items-center gap-5 px-4 pt-10 pb-24 text-center">
      <div className="poster grid h-64 w-full place-items-center rounded-[2rem]">
        <Pip mood="curious" className="size-72 translate-y-10" />
      </div>
      <h1 className="text-4xl">Challenge a friend</h1>
      <p className="max-w-[42ch] text-soft">
        Send them this link. The {MODES[view.mode].name.toLowerCase()} starts the moment they open
        it. It works once, for the next hour.
      </p>
      <div className="flex w-full items-center gap-2 rounded-2xl border border-line p-2 pl-4">
        <span
          className="min-w-0 flex-1 truncate text-left font-mono text-[14px]"
          suppressHydrationWarning
        >
          {link.current || `/join/${view.invite}`}
        </span>
        <button
          type="button"
          className="btn btn-pip rounded-xl"
          onClick={async () => {
            await navigator.clipboard.writeText(link.current);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
          }}
        >
          <span className="t-swap" data-on={copied || undefined}>
            {copied ? 'Copied' : 'Copy link'}
          </span>
        </button>
      </div>
      <p className="t-shimmer text-soft" role="status">
        Waiting for your friend
      </p>
    </main>
  );
}
