'use client';
import { useState } from 'react';
import { sounds } from '@/lib/sounds';
import { goalsFrom } from '@/lib/wins';
import { Flame } from './flame';
import { Pip } from './pip';

/**
 * A promise to yourself, for a number of days you pick. Nothing is taken away if
 * you miss it: the shields still count, and you can pick another one.
 */
export function Goal({ streak, onDone }: { streak: number; onDone: (goal?: number) => void }) {
  const options = goalsFrom(streak);
  const [pick, setPick] = useState(options[1]?.days ?? options[0]?.days ?? 7);
  const [busy, setBusy] = useState(false);
  const chosen = options.find((o) => o.days === pick);
  return (
    <section className="mx-auto w-full max-w-md">
      <p
        key={pick}
        className="hug-say arrive relative mx-auto w-fit max-w-[20rem] rounded-2xl border-2 border-line px-5 py-3 text-[1.05rem] font-medium"
      >
        {chosen?.say}
      </p>
      <div className="relative mx-auto mt-4 h-40 w-64" aria-hidden="true">
        <span className="absolute bottom-0 left-5 block">
          <Flame className="w-32" />
          {/* The day it is for, on a page torn off a calendar. */}
          <span className="absolute inset-x-6 bottom-1 grid h-[4.750rem] overflow-hidden rounded-xl border-[3px] border-[#ff9a0a] bg-white">
            <span className="h-4 bg-[#ff3f4e]" />
            <span
              key={pick}
              className="score-pop grid place-items-center font-display text-4xl font-extrabold text-[#ff3f4e]"
            >
              {pick}
            </span>
          </span>
        </span>
        <Pip mood="curious" look={-0.7} className="absolute! right-0 -bottom-2 size-32" />
      </div>
      <h1 className="mt-5 text-[2.1rem] font-extrabold">Pick a goal</h1>
      <fieldset className="mt-5 grid gap-3">
        <legend className="sr-only">How many days in a row?</legend>
        {options.map((o) => (
          <label
            key={o.days}
            data-state={pick === o.days ? 'held' : undefined}
            className="key flex cursor-pointer items-center justify-between px-5 py-4 text-lg has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-text"
          >
            <input
              type="radio"
              name="goal"
              className="sr-only"
              checked={pick === o.days}
              onChange={() => {
                sounds.tap();
                setPick(o.days);
              }}
            />
            <span className="font-bold">{o.days} days</span>
            <span className="text-base text-soft">{o.name}</span>
          </label>
        ))}
      </fieldset>
      <button
        type="button"
        disabled={busy}
        className="btn btn-pip mt-6 h-14 w-full rounded-2xl text-lg"
        onClick={async () => {
          setBusy(true);
          sounds.full();
          const ok = await fetch('/api/me/goal', {
            method: 'PUT',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ goal: pick }),
          }).then(
            (r) => r.ok,
            () => false,
          );
          onDone(ok ? pick : undefined);
        }}
      >
        Commit to my goal
      </button>
      <button
        type="button"
        className="mt-2 h-11 w-full font-semibold text-soft"
        onClick={() => onDone()}
      >
        Not now
      </button>
    </section>
  );
}
