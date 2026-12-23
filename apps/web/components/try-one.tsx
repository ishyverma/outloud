'use client';
import Link from 'next/link';
import { useState } from 'react';
import type { Mood } from '@/lib/moods';
import { Arrow } from './icons';
import { Pip } from './pip';
import { type Asked, Questions } from './questions';

/** A real taste of the game, before anyone has to click through to it. Nothing is saved. */
export function TryOne({ rounds }: { rounds: (Asked & { answer: string; why: string })[] }) {
  const [at, setAt] = useState(0);
  const [marks, setMarks] = useState<boolean[]>([]);
  const answered = marks.length > at;
  const last = marks.at(-1);
  const over = answered && at === rounds.length - 1;
  const score = marks.filter(Boolean).length;
  const round = rounds[at];
  const mood: Mood = !answered ? 'curious' : last ? 'proud' : 'caring';
  if (!round) return null;
  return (
    <section className="mt-24 grid items-center gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-14">
      <div>
        <h2 className="max-w-[12ch] text-[clamp(2.4rem,5vw,3.6rem)] leading-[0.92] font-extrabold tracking-[-0.035em]">
          Which pattern solves it?
        </h2>
        <div className="mt-6 flex items-end gap-3">
          <Pip mood={mood} className="-ml-4 size-44 sm:size-52" />
          <div
            aria-live="polite"
            className="say relative mb-14 max-w-[30ch] rounded-2xl bg-raised px-4 py-3"
          >
            <p key={`${at}${answered}`} className="arrive">
              {!answered
                ? at
                  ? 'Next one. What does the wording give away?'
                  : 'No coding yet. Read it and name the idea behind it.'
                : `${last ? 'Yes!' : `It's ${round.answer}.`} ${round.why}`}
            </p>
          </div>
        </div>
      </div>
      <div>
        <Questions
          questions={rounds}
          at={at}
          locked={answered}
          keys={false}
          answer={async (_, pick) => {
            const right = pick === round.answer;
            setMarks((m) => [...m, right]);
            return { right, answer: round.answer };
          }}
        />
        <div className="mt-5 flex min-h-12 flex-wrap items-center gap-4">
          {over ? (
            <>
              <Link
                href="/play/pattern"
                className="arrive btn btn-pip h-12 rounded-full px-7 text-base"
              >
                Now against someone <Arrow className="size-5" />
              </Link>
              <span className="text-soft">
                You got {score} of {rounds.length}.
              </span>
            </>
          ) : answered ? (
            <button
              type="button"
              className="arrive btn btn-pip h-12 rounded-full px-7 text-base"
              onClick={() => setAt(at + 1)}
            >
              Next question
            </button>
          ) : (
            <span className="text-soft">
              {at + 1} of {rounds.length}
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
