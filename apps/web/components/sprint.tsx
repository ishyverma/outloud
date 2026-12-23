'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { SPRINT_MISSES, SPRINT_MS } from '@/lib/game';
import { sounds } from '@/lib/sounds';
import { Pip } from './pip';
import { type Asked, type Marked, Questions } from './questions';
import { Review, type ReviewRow } from './review';
import { Share } from './share';
import { Confetti, Roll } from './win';

type Phase =
  | { at: 'ready' }
  | { at: 'counting'; until: number }
  | { at: 'playing'; id: string; endsAt: number; gap: number; questions: Asked[] }
  | { at: 'over'; id: string; score: number };

/** Someone's finished sprint, to play again with the same questions. */
export interface Target {
  id: string;
  name: string;
  score: number;
  mine: boolean;
}

export function Sprint({ best, target }: { best: number; target?: Target }) {
  const [phase, setPhase] = useState<Phase>({ at: 'ready' });
  const [score, setScore] = useState(0);
  const [misses, setMisses] = useState(0);
  const [q, setQ] = useState(0);
  const [pause, setPause] = useState(false);
  const [now, setNow] = useState(0);
  const [error, setError] = useState('');
  const [rows, setRows] = useState<ReviewRow[]>([]);
  const top = useRef(best);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(t);
  }, []);

  async function go() {
    setError('');
    setScore(0);
    setMisses(0);
    setQ(0);
    setRows([]);
    setPhase({ at: 'counting', until: Date.now() + 3000 });
    const [r] = await Promise.all([
      fetch('/api/sprints', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ beats: target?.id }),
      })
        .then((x) => (x.ok ? x.json() : undefined))
        .catch(() => undefined),
      new Promise((ok) => setTimeout(ok, 3000)),
    ]);
    if (!r) {
      setError('Could not start. Try again.');
      return setPhase({ at: 'ready' });
    }
    setPhase({
      at: 'playing',
      id: r.id,
      endsAt: r.endsAt,
      gap: r.now - Date.now(),
      questions: r.questions,
    });
  }

  const left = phase.at === 'playing' ? phase.endsAt - (now + phase.gap) : SPRINT_MS;
  useEffect(() => {
    if (phase.at === 'playing' && left <= 0) end(score);
  });
  function end(final: number) {
    if (phase.at !== 'playing') return;
    if (final > top.current) top.current = final;
    if (target ? final > target.score : final >= 10) sounds.win();
    setPhase({ at: 'over', id: phase.id, score: final });
  }

  const answer = async (question: number, pick: string): Promise<Marked | undefined> => {
    if (phase.at !== 'playing') return;
    const r = await fetch(`/api/sprints/${phase.id}/answer`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ question, pick }),
    });
    if (!r.ok) {
      if (r.status === 409) end(score);
      return;
    }
    const out = await r.json();
    setScore(out.score);
    setMisses(out.misses);
    const statement = phase.questions[question]?.statement ?? '';
    setRows((all) => [
      ...all,
      {
        slug: out.slug,
        title: out.title,
        statement,
        pick,
        right: out.right,
        answer: out.answer,
        why: out.why,
      },
    ]);
    setPause(true);
    setTimeout(
      () => {
        setPause(false);
        if (out.done) end(out.score);
        else setQ(question + 1);
      },
      out.right ? 350 : 1250,
    );
    return out;
  };

  if (phase.at === 'ready' || phase.at === 'over') {
    const over = phase.at === 'over' ? phase : undefined;
    const won = Boolean(over && target && over.score > target.score);
    const great = target ? won : Boolean(over && over.score > 0 && over.score >= top.current);
    const line = target
      ? !over
        ? target.mine
          ? 'This is your own score. Send the link to a friend and see if they can beat it.'
          : `The same questions ${target.name} had. ${SPRINT_MISSES} wrong answers end it early.`
        : won
          ? `You beat ${target.name} by ${over.score - target.score}. Send yours back.`
          : over.score === target.score
            ? `Level with ${target.name}. One more would do it.`
            : `${target.name} got ${target.score}. You were ${target.score - over.score} away.`
      : over
        ? great
          ? 'Your best today.'
          : over.score
            ? `Your best today is ${top.current}.`
            : 'Everyone starts there. The answers are below, so the next one goes better.'
        : `Name the pattern behind as many problems as you can. ${SPRINT_MISSES} wrong answers end it early.${best ? ` Your best today: ${best}.` : ''}`;
    return (
      <main className="mx-auto grid max-w-2xl gap-5 px-4 pt-6 pb-24 sm:px-6">
        {over && (target ? won : over.score >= 10) && <Confetti />}
        <div className="poster relative h-72 overflow-hidden rounded-[2rem] text-white">
          <div className="absolute top-7 left-7 z-10">
            <p className="text-lg font-medium text-white/85">Pattern sprint</p>
            <h1 className="mt-1 max-w-[10ch] text-[clamp(2.8rem,9vw,5rem)] leading-[0.86] font-extrabold tracking-[-0.035em]">
              {over ? (
                <>
                  <Roll value={over.score} /> right
                </>
              ) : target ? (
                <>
                  {target.mine ? 'You' : target.name} got {target.score}.{' '}
                  {!target.mine && 'Beat it.'}
                </>
              ) : (
                <>
                  60 seconds.
                  <br />
                  Go.
                </>
              )}
            </h1>
          </div>
          <Pip
            mood={
              over
                ? great
                  ? 'proud'
                  : over.score
                    ? 'happy'
                    : 'caring'
                : target
                  ? 'curious'
                  : 'surprised'
            }
            className="absolute! -right-6 -bottom-20 size-80"
          />
        </div>
        <p className="text-lg text-soft">{line}</p>
        {error && <p className="text-bad">{error}</p>}
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            className="btn btn-pip h-12 rounded-full px-8 text-base"
            onClick={go}
          >
            {over ? 'Again' : 'Start'}
          </button>
          {(over ? over.score > 0 : target?.mine) && (
            <Share
              label="Challenge a friend"
              path={`/beat/${over?.id ?? target?.id}`}
              text={`I named ${over?.score ?? target?.score} patterns in 60 seconds. Same questions, your turn:`}
            />
          )}
          <Link
            href="/leaderboard?board=sprint"
            className="btn btn-quiet h-12 rounded-full px-6 text-base"
          >
            Today's best
          </Link>
        </div>
        {over && <Review rows={rows} />}
      </main>
    );
  }

  if (phase.at === 'counting')
    return (
      <main className="grid place-items-center pt-24">
        <span
          key={Math.ceil((phase.until - now) / 1000)}
          className="count-pop font-display text-[8rem] leading-none font-extrabold"
        >
          {Math.max(1, Math.ceil((phase.until - now) / 1000))}
        </span>
      </main>
    );

  return (
    <main className="mx-auto grid max-w-3xl gap-4 px-4 pt-4 pb-20 sm:px-6">
      <div className="flex items-center gap-5 rounded-[1.75rem] bg-ink px-6 py-4 text-white">
        <span className="font-display text-4xl font-extrabold tabular-nums">
          <span className="sr-only">Score </span>
          <Roll value={score} />
        </span>
        <span className="flex gap-1.5">
          <span className="sr-only">{SPRINT_MISSES - misses} lives left</span>
          {Array.from({ length: SPRINT_MISSES }, (_, i) => (
            <span
              key={i}
              className={`size-3 rounded-full transition-colors ${i < SPRINT_MISSES - misses ? 'bg-[#7fa1ff]' : 'bg-white/15'}`}
            />
          ))}
        </span>
        <span className="ml-auto font-display text-3xl font-extrabold tabular-nums" role="timer">
          {Math.max(0, Math.ceil(left / 1000))}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-raised">
        <div
          className="h-full origin-left rounded-full bg-pip"
          style={{ transform: `scaleX(${Math.max(0, left / SPRINT_MS)})` }}
        />
      </div>
      <Questions questions={phase.questions} at={q} locked={pause} answer={answer} />
    </main>
  );
}
