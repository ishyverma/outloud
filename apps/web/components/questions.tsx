'use client';
import type { Pattern } from '@outloud/problems/shared';
import { useEffect, useState } from 'react';
import { sounds } from '@/lib/sounds';
import { Prose } from './prose';

export interface Asked {
  statement: string;
  options: string[];
}
export interface Marked {
  right: boolean;
  answer: string;
}

/** One question at a time, answered by click or by the keys 1 to 4. */
export function Questions({
  questions,
  at,
  locked,
  keys = true,
  answer,
}: {
  questions: Asked[];
  at: number;
  locked: boolean;
  /** Off where the page isn't only a game, so typing elsewhere can't answer. */
  keys?: boolean;
  answer: (q: number, pick: string) => Promise<Marked | undefined>;
}) {
  const [picked, setPicked] = useState<{ q: number; pick: string; mark?: Marked }>();
  const q = questions[at];
  const busy = picked?.q === at;

  async function choose(pick: string) {
    if (!q || busy || locked) return;
    setPicked({ q: at, pick });
    const mark = await answer(at, pick);
    if (!mark) return setPicked(undefined);
    (mark.right ? sounds.right : sounds.wrong)();
    setPicked({ q: at, pick, mark });
  }
  useEffect(() => {
    if (!keys) return;
    const press = (e: KeyboardEvent) => {
      const pick = q?.options[Number(e.key) - 1];
      if (pick && !e.metaKey && !e.ctrlKey) void choose(pick);
    };
    addEventListener('keydown', press);
    return () => removeEventListener('keydown', press);
  });
  if (!q) return <p className="py-16 text-center text-soft">That was every question.</p>;
  const mark = busy ? picked?.mark : undefined;
  return (
    <section key={at} className="question-in grid gap-4">
      <div className="min-h-32 rounded-[1.5rem] border border-line bg-panel px-6 py-5 text-[1.08rem]">
        <p className="mb-2 text-[13px] font-medium text-soft">Question {at + 1}</p>
        <Prose>{q.statement}</Prose>
      </div>
      <div className="grid gap-2.5 sm:grid-cols-2">
        {q.options.map((o, i) => {
          const right = mark && o === mark.answer;
          const wrong = mark && picked?.pick === o && !mark.right;
          return (
            <button
              key={o}
              type="button"
              disabled={busy || locked}
              onClick={() => choose(o)}
              data-state={
                right ? 'right' : wrong ? 'wrong' : busy && picked?.pick === o ? 'sent' : undefined
              }
              className="option btn h-14 justify-start rounded-2xl border border-line text-base disabled:opacity-100"
            >
              {keys && (
                <kbd className="grid size-6 place-items-center rounded-md bg-raised font-mono text-[12px] max-sm:hidden">
                  {i + 1}
                </kbd>
              )}
              {o as Pattern}
            </button>
          );
        })}
      </div>
    </section>
  );
}
