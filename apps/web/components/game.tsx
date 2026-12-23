'use client';
import type { Pattern } from '@outloud/problems/shared';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useTransition } from 'react';
import type { Mood } from '@/lib/moods';
import type { Round } from '@/lib/server/rounds';
import { sounds } from '@/lib/sounds';
import { Pip } from './pip';
import { Prose } from './prose';
import { Confetti } from './win';

const BEST = 'outloud:best-run';

export function Game({ rounds }: { rounds: Round[] }) {
  const router = useRouter();
  const [loading, again] = useTransition();
  const [at, setAt] = useState(0);
  const [picks, setPicks] = useState<Pattern[]>([]);
  const [best, setBest] = useState(0);
  const next = useRef<HTMLButtonElement>(null);
  const r = rounds[at];
  const picked = picks[at];
  const score = rounds.filter((x, i) => picks[i] === x.answer).length;
  const over = at >= rounds.length;

  useEffect(() => setBest(Number(localStorage.getItem(BEST) ?? 0)), []);
  useEffect(() => {
    if (picked) next.current?.focus();
  }, [picked]);

  function pick(p: Pattern) {
    if (!r || picked) return;
    setPicks([...picks, p]);
    (p === r.answer ? sounds.right : sounds.wrong)();
  }
  function forward() {
    setAt(at + 1);
    if (at + 1 < rounds.length) return;
    if (score === rounds.length) sounds.win();
    if (score > best) {
      localStorage.setItem(BEST, String(score));
      setBest(score);
    }
  }
  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      const p = r?.options[Number(e.key) - 1];
      if (p) pick(p);
    };
    addEventListener('keydown', press);
    return () => removeEventListener('keydown', press);
  });

  const mood: Mood = over
    ? score >= rounds.length - 1
      ? 'proud'
      : 'happy'
    : !picked
      ? 'curious'
      : picked === r?.answer
        ? 'proud'
        : 'caring';

  return (
    <main className="mx-auto max-w-2xl px-4 pt-6 pb-20 sm:px-6">
      <div
        role="img"
        aria-label={`Question ${Math.min(at + 1, rounds.length)} of ${rounds.length}`}
        className="flex gap-1.5"
      >
        {rounds.map((x, i) => (
          <span key={x.slug} className="h-2 flex-1 overflow-hidden rounded-full bg-raised">
            <span
              className={`block h-full origin-left rounded-full transition-transform duration-300 ease-out ${picks[i] === x.answer ? 'bg-pip' : 'bg-faint'} ${picks[i] ? '' : 'scale-x-0'}`}
            />
          </span>
        ))}
      </div>
      <div className="poster mt-4 h-52 rounded-[1.75rem] text-white">
        <h1 className="absolute top-7 left-7 z-10 max-w-[8ch] text-[clamp(2.2rem,6vw,3.4rem)] leading-[0.9] font-extrabold tracking-[-0.03em]">
          {over ? `${score} of ${rounds.length}` : 'Guess the pattern'}
        </h1>
        <Pip mood={mood} className="absolute! -right-4 -bottom-20 size-80 sm:right-8" />
      </div>

      {over ? (
        <section className="arrive mt-4 text-center">
          {score === rounds.length && <Confetti />}
          <p className="mt-2 text-soft">
            {score === rounds.length
              ? 'Every single one. You see the shape before the details.'
              : 'Spotting the pattern is half of solving it. It gets quicker with every round.'}
            {best > 0 && ` Your best is ${best}.`}
          </p>
          <button
            type="button"
            className="btn btn-pip mt-6 h-12 px-6 text-base"
            disabled={loading}
            onClick={() => again(() => router.refresh())}
          >
            Play again
          </button>
          <ul className="mt-10 text-left">
            {rounds.map((x, i) => (
              <li key={x.slug} className="border-t border-line">
                <Link
                  href={`/problems/${x.slug}`}
                  className="-mx-3 flex justify-between gap-4 rounded-xl px-3 py-3 hover:bg-panel"
                >
                  <span>{x.title}</span>
                  <span className={picks[i] === x.answer ? 'text-good' : 'text-soft'}>
                    {x.answer}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        r && (
          <section key={r.slug} className="arrive mt-4">
            <div className="rounded-2xl border border-line bg-panel px-5 py-4 text-[1.05rem]">
              <Prose>{r.statement}</Prose>
            </div>
            <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {r.options.map((p, i) => {
                const right = picked && p === r.answer;
                const wrong = picked === p && p !== r.answer;
                return (
                  <button
                    key={p}
                    type="button"
                    disabled={Boolean(picked)}
                    onClick={() => pick(p)}
                    className={`btn h-14 justify-start border text-base disabled:opacity-100 ${right ? 'border-pip bg-pip text-pip-ink' : wrong ? 'shake border-bad text-bad' : picked ? 'border-line text-faint' : 'border-line hover:bg-raised'}`}
                  >
                    <kbd className="font-mono text-[13px] opacity-60 max-sm:hidden">{i + 1}</kbd>
                    {p}
                  </button>
                );
              })}
            </div>
            <div role="status" className="mt-5 min-h-28">
              {picked && (
                <div className="arrive">
                  <p className="font-medium">
                    {picked === r.answer ? 'Yes!' : `This one is ${r.answer.toLowerCase()}.`}
                  </p>
                  <div className="mt-1 text-soft">
                    <Prose>{r.why}</Prose>
                  </div>
                  <button
                    ref={next}
                    type="button"
                    className="btn btn-pip mt-4 h-11 px-6"
                    onClick={forward}
                  >
                    {at + 1 === rounds.length ? 'See how you did' : 'Next'}
                  </button>
                </div>
              )}
            </div>
          </section>
        )
      )}
    </main>
  );
}
