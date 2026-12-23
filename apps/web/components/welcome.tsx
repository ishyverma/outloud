'use client';
import Link from 'next/link';
import { type ReactNode, useEffect, useState } from 'react';
import type { Mood } from '@/lib/moods';
import { sounds } from '@/lib/sounds';
import { Check } from './icons';
import { type Landing, Piece, type PieceName } from './pieces';
import { Pip } from './pip';
import { ToyPit } from './toy-pit';

const WHY = [
  ['interview', 'An interview is coming', 'mic', "Then let's get you ready, out loud."],
  ['class', 'It is part of my course', 'braces', 'Good. We can make it stick.'],
  ['better', 'I want to get better', 'bolt', 'I like you already.'],
  ['fun', 'Just for fun', 'coin', 'The best reason there is.'],
] as const satisfies readonly (readonly [string, string, PieceName, string])[];
const LEVEL = [
  ['new', "I'm new to this", 'Everyone starts here. We go one step at a time.'],
  ['some', 'I know loops and lists', "That's most of what you need."],
  ['solved', "I've solved a few problems", "Nice. We'll skip the slow part."],
  ['often', 'I practise a lot', 'Then you want someone to beat.'],
] as const;
type Why = (typeof WHY)[number][0];
type Level = (typeof LEVEL)[number][0];

const THINGS = {
  mix: ['/games/mix', 'Play the daily mix', 'Eight little games, about five minutes', 'coin'],
  learn: ['/learn', 'Follow the path', 'Solve your first problem with Pip', 'tree'],
  duel: ['/play/pattern', 'Duel someone', 'Name the pattern before they do', 'bolt'],
  daily: ['/daily', "Solve today's problem", 'The same one for everyone', 'star'],
  interview: ['/interview', 'Try a mock interview', 'Pip asks, and writes you a report', 'mic'],
} as const satisfies Record<string, readonly [string, string, string, PieceName]>;

/** Three things to do, in the order that suits the answers. */
function planFor(why: Why, level: Level): (keyof typeof THINGS)[] {
  if (level === 'often')
    return why === 'interview' ? ['interview', 'duel', 'daily'] : ['duel', 'daily', 'interview'];
  if (level === 'solved')
    return why === 'interview' ? ['learn', 'interview', 'mix'] : ['mix', 'learn', 'duel'];
  return why === 'interview' ? ['learn', 'mix', 'interview'] : ['mix', 'learn', 'duel'];
}

const FALL: Landing[] = [
  ['stack', 8, 10, 4.4, -12],
  ['coin', 84, 9, 3.6, 14],
  ['tree', 88, 44, 4.2, 8],
  ['hash', 5, 46, 3.8, -14],
  ['star', 27, 5, 2.6, 10],
  ['braces', 66, 5, 3.4, 10],
  ['bolt', 20, 28, 2.8, -10],
];

export function Welcome() {
  const [step, setStep] = useState(0);
  const [why, setWhy] = useState<Why>();
  const [level, setLevel] = useState<Level>();
  const plan = why && level ? planFor(why, level) : [];
  useEffect(() => {
    if (step === 3) sounds.win();
  }, [step]);
  const said = [
    '',
    WHY.find((w) => w[0] === why)?.[3] ?? 'What brings you here?',
    LEVEL.find((l) => l[0] === level)?.[2] ?? 'How much do you know already?',
    "Here's what I'd do.",
  ][step];
  const mood: Mood =
    step === 3 ? 'proud' : (step === 1 && why) || (step === 2 && level) ? 'happy' : 'curious';
  const ready = step === 1 ? why : step === 2 ? level : true;

  if (!step)
    return (
      <main className="relative grid min-h-svh content-end justify-items-center overflow-hidden bg-pip px-5 pb-8 text-center text-white">
        <ToyPit pieces={FALL} />
        <p className="hug-say rise relative rounded-2xl bg-white px-6 py-3 text-xl font-semibold text-ink after:right-auto! after:left-1/2 after:-ml-2 after:border-0! after:bg-white!">
          Hi! I'm Pip.
        </p>
        <Pip mood="wave" className="mt-3 size-[min(22rem,72vw)]" />
        <h1 className="rise relative mt-5 max-w-[14ch] text-[clamp(2.6rem,7vw,4.6rem)] leading-[0.88] font-extrabold tracking-[-0.045em] [--i:1]">
          Learn the hard part of coding, out loud
        </h1>
        <div className="rise relative mt-7 grid w-full max-w-sm gap-3 [--i:2]">
          <button
            type="button"
            className="btn btn-white h-14 rounded-2xl text-lg"
            onClick={() => setStep(1)}
          >
            Get started
          </button>
          <Link href="/you" className="grid h-12 place-items-center font-semibold text-white/90">
            I already have an account
          </Link>
        </div>
      </main>
    );
  return (
    <main className="mx-auto flex min-h-svh max-w-xl flex-col px-5 pt-5 sm:pt-8">
      <div className="flex items-center gap-4">
        <button
          type="button"
          aria-label="Back"
          className="link -m-2 p-2 text-2xl leading-none"
          onClick={() => setStep(step - 1)}
        >
          ←
        </button>
        <div
          className="gauge flex-1"
          role="progressbar"
          aria-label="Progress"
          aria-valuenow={step}
          aria-valuemin={0}
          aria-valuemax={3}
        >
          <span style={{ ['--at' as string]: step / 3 }} />
        </div>
      </div>
      <div className="mt-6 flex items-end gap-2">
        <Pip mood={mood} look={0.5} className="-ml-3 size-32" />
        <h1
          key={said}
          aria-live="polite"
          className="arrive say say-line relative mb-9 rounded-2xl border-2 border-line bg-bg px-5 py-3.5 font-sans text-lg leading-snug font-semibold tracking-normal"
        >
          {said}
        </h1>
      </div>
      {/* transitions.dev: page side-by-side. The next step comes in from the right. */}
      <div key={step} className="round-in mt-3 flex-1">
        {step === 1 && (
          <Choices
            name="why"
            options={WHY.map(([id, label, icon]) => ({
              id,
              label,
              icon: <Piece name={icon} className="size-9" />,
            }))}
            value={why}
            onChange={setWhy}
          />
        )}
        {step === 2 && (
          <Choices
            name="level"
            options={LEVEL.map(([id, label], i) => ({ id, label, icon: <Bars full={i + 1} /> }))}
            value={level}
            onChange={setLevel}
          />
        )}
        {step === 3 && (
          <ol className="grid gap-3">
            {plan.map((k, i) => {
              const [href, name, about, icon] = THINGS[k];
              return (
                <li key={k} className="rise" style={{ ['--i' as string]: i * 2 + 1 }}>
                  <Link href={href} className="key flex items-center gap-4 px-4 py-3.5">
                    <Piece name={icon} className="size-12 shrink-0" />
                    <span className="flex-1">
                      <span className="block font-display text-xl leading-tight font-bold">
                        {name}
                      </span>
                      <span className="text-soft">{about}</span>
                    </span>
                    <span className="font-display text-2xl font-extrabold text-faint">{i + 1}</span>
                  </Link>
                </li>
              );
            })}
          </ol>
        )}
      </div>
      <div className="sticky bottom-0 -mx-5 mt-6 border-t-2 border-line bg-bg px-5 pt-4 pb-[calc(1.250rem+env(safe-area-inset-bottom))]">
        {step === 3 ? (
          <Link
            href={plan[0] ? THINGS[plan[0]][0] : '/games/mix'}
            className="btn btn-pip h-14 w-full rounded-2xl text-lg"
          >
            Start with the first one
          </Link>
        ) : (
          <button
            type="button"
            disabled={!ready}
            className="btn btn-pip h-14 w-full rounded-2xl text-lg"
            onClick={() => setStep(step + 1)}
          >
            Continue
          </button>
        )}
      </div>
    </main>
  );
}

function Choices<T extends string>({
  name,
  options,
  value,
  onChange,
}: {
  name: string;
  options: { id: T; label: string; icon: ReactNode }[];
  value?: T;
  onChange: (v: T) => void;
}) {
  return (
    <fieldset className="grid gap-3">
      <legend className="sr-only">Pick one</legend>
      {options.map((o) => (
        <label
          key={o.id}
          data-state={value === o.id ? 'held' : undefined}
          className="key flex cursor-pointer items-center gap-4 px-4 py-3.5 text-lg font-medium has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-text"
        >
          <input
            type="radio"
            name={name}
            value={o.id}
            checked={value === o.id}
            onChange={() => {
              sounds.tap();
              onChange(o.id);
            }}
            className="sr-only"
          />
          <span className="shrink-0">{o.icon}</span>
          <span className="flex-1">{o.label}</span>
          <span
            className={`grid size-7 place-items-center rounded-full ${value === o.id ? 'score-pop bg-pip text-white' : 'border-2 border-line text-transparent'}`}
          >
            <Check className="size-4 [stroke-width:3]" />
          </span>
        </label>
      ))}
    </fieldset>
  );
}

/** Signal bars: how much you already know. */
function Bars({ full }: { full: number }) {
  return (
    <span aria-hidden="true" className="flex h-9 w-9 items-end gap-1">
      {[10, 18, 27, 36].map((h, i) => (
        <span
          key={h}
          className={`flex-1 rounded-[3px] ${i < full ? 'bg-pip' : 'bg-raised'}`}
          style={{ height: h }}
        />
      ))}
    </span>
  );
}
