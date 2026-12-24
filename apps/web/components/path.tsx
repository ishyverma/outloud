'use client';
import { PATTERNS, type Pattern, type Problem } from '@outloud/problems/shared';
import Link from 'next/link';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { GAMES, type Kind } from '@/lib/arcade/rounds';
import type { Mood } from '@/lib/moods';
import { sounds } from '@/lib/sounds';
import { Toy } from './arcade/solid';
import { Arrow, Check } from './icons';
import { Piece, type PieceName } from './pieces';
import { Pip } from './pip';

/** A tiny picture of how each pattern works. */
const PICTURES: Record<Pattern, string> = {
  'Arrays and hashing': 'M4 9h16v6H4zM9.300 9v6M14.700 9v6',
  Strings: 'M5 18L9.500 6 14 18M6.500 14h6M17 10v8M17 14a2.500 2.500 0 1 1 0 .1',
  'Two pointers': 'M4 12h6M7.500 9l3 3-3 3M20 12h-6M16.500 9l-3 3 3 3',
  'Sliding window': 'M7 6h10v12H7zM3 9v6M21 9v6M12 10v4',
  Stack: 'M5 17h14M5 12h14M5 7h14',
  'Binary search': 'M4 12h16M12 6v12M8 9v6M16 9v6',
  'Linked list': 'M3 9h6v6H3zM15 9h6v6h-6zM9 12h6',
  Trees: 'M12 6L6 13M12 6l6 7M6 13l-2 5M6 13l3 5M18 13v5',
  Heaps: 'M12 4l8 15H4zM8 12h8',
  Intervals: 'M4 7h9M9 12h11M5 17h7',
  Greedy: 'M4 18h4v-4h4v-4h4V6h4',
  Matrix: 'M5 5h14v14H5zM5 12h14M12 5v14',
  Graphs: 'M6 7l12 3M6 7l4 11M18 10l-8 8M6 7h.01M18 10h.01M10 18h.01',
  Backtracking: 'M5 19V9a4 4 0 0 1 4-4h6a4 4 0 0 1 0 8H9M12 10l-3 3 3 3',
  'Dynamic programming': 'M5 19v-4M10 19v-7M15 19V9M20 19V5',
  Tries: 'M12 5v5M12 10l-6 4M12 10l6 4M6 14v5M18 14v5',
  'Math and bits': 'M8 6v5M5.500 8.500h5M14 8.500h5M6 15l4 4M10 15l-4 4M14 17h5',
};

/** The little game halfway through each unit, and the toy it is drawn with. */
const GAME: Record<Pattern, Kind> = {
  'Arrays and hashing': 'match',
  Strings: 'order',
  'Two pointers': 'bug',
  'Sliding window': 'match',
  Stack: 'stack',
  'Binary search': 'find',
  'Linked list': 'order',
  Trees: 'walk',
  Heaps: 'race',
  Intervals: 'bug',
  Greedy: 'race',
  Matrix: 'bug',
  Graphs: 'walk',
  Backtracking: 'order',
  'Dynamic programming': 'race',
  Tries: 'walk',
  'Math and bits': 'match',
};
const TOY: Record<Kind, PieceName> = {
  match: 'bubble',
  bug: 'bug',
  order: 'stack',
  find: 'window',
  stack: 'braces',
  walk: 'tree',
  race: 'bolt',
};
/** What Pip is up to beside each unit. */
const SCENES: [Mood, PieceName][] = [
  ['wave', 'coin'],
  ['curious', 'hash'],
  ['cheer', 'speaker'],
  ['thinking', 'braces'],
  ['happy', 'star'],
  ['sleepy', 'flame'],
];
const COATS = [
  { banner: 'bg-pip text-white [--edge:#1a3dc4]' },
  { banner: 'bg-ink text-white [--edge:#000000]' },
  { banner: 'bg-sky text-ink [--edge:#8fb0ee]' },
];

type Item = Pick<Problem, 'slug' | 'title' | 'difficulty' | 'pattern'> & { solved: boolean };
type Stop =
  | { kind: 'lesson'; id: string; part: number; items: Item[] }
  | { kind: 'game'; id: string; game: Kind }
  | { kind: 'trophy'; id: string; done: boolean; left: number };

const LEVELS = ['Easy', 'Medium', 'Hard'];
const PER_STOP = 4;

function stopsFor(name: Pattern, items: Item[]): Stop[] {
  const sorted = [...items].sort(
    (a, b) => LEVELS.indexOf(a.difficulty) - LEVELS.indexOf(b.difficulty),
  );
  const stops: Stop[] = [];
  for (let i = 0; i < sorted.length; i += PER_STOP)
    stops.push({
      kind: 'lesson',
      id: `${name}-${i}`,
      part: i / PER_STOP + 1,
      items: sorted.slice(i, i + PER_STOP),
    });
  // A break after the second stop, when the idea is fresh.
  stops.splice(Math.min(2, stops.length), 0, {
    kind: 'game',
    id: `${name}-game`,
    game: GAME[name],
  });
  const left = items.filter((p) => !p.solved).length;
  stops.push({ kind: 'trophy', id: `${name}-trophy`, done: !left, left });
  return stops;
}

/** How far each stop sits from the middle. The path swings out and comes back. */
const SWING = [0, -1, -1.65, -1, 0, 1, 1.65, 1];
const swing = (i: number, flip: boolean) => (SWING[i % 8] ?? 0) * (flip ? -1 : 1);

/** Four short arcs around a stop, one for each problem in it. */
function Ring({ items }: { items: Item[] }) {
  const n = items.length;
  const gap = n > 1 ? 7 : 0;
  const solved = items.filter((p) => p.solved).length;
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className="absolute -inset-[0.8rem] -rotate-90">
      {items.map((p, i) => (
        <circle
          key={p.slug}
          cx="50"
          cy="50"
          r="46"
          fill="none"
          stroke={i < solved ? 'var(--pip)' : 'var(--raised)'}
          strokeWidth="6.500"
          strokeLinecap="round"
          pathLength="100"
          strokeDasharray={`${100 / n - gap} 100`}
          strokeDashoffset={-(100 / n) * i - gap / 2}
        />
      ))}
    </svg>
  );
}

const STAR =
  'M12 3.200l2.700 5.500 6 .9-4.400 4.200 1.100 6L12 17l-5.400 2.800 1.100-6L3.300 9.600l6-.9z';

/** One long road through every pattern. Nothing on it is locked. */
export function Path({
  problems,
  here,
  next,
  onOpen,
}: {
  problems: Item[];
  /** The slug of the problem to do next. */
  next: string;
  /** The unit the next problem is in. */
  here: Pattern;
  onOpen: (p: Pattern) => void;
}) {
  const [open, setOpen] = useState<string>();
  const [away, setAway] = useState<'up' | 'down'>();
  const units = PATTERNS.map((name) => {
    const mine = problems.filter((p) => p.pattern === name);
    return { name, items: mine, stops: stopsFor(name, mine) };
  });
  const lessons = units
    .find((u) => u.name === here)
    ?.stops.filter((s) => s.kind === 'lesson' && s.items.some((p) => !p.solved));
  const now = (
    lessons?.find((s) => s.kind === 'lesson' && s.items.some((p) => p.slug === next)) ??
    lessons?.[0]
  )?.id;

  // When the stop you are at is off the screen, an arrow points the way back.
  useEffect(() => {
    const el = document.querySelector('[data-here]');
    if (!el) return;
    const watch = new IntersectionObserver(([e]) => {
      if (e) setAway(e.isIntersecting ? undefined : e.boundingClientRect.top < 0 ? 'up' : 'down');
    });
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(undefined);
    const press = (e: PointerEvent) => {
      if (!(e.target as Element).closest('[data-stop]')) setOpen(undefined);
    };
    addEventListener('keydown', key);
    addEventListener('pointerdown', press);
    return () => {
      removeEventListener('keydown', key);
      removeEventListener('pointerdown', press);
    };
  }, [open]);

  return (
    <div className="mx-auto max-w-[27rem]">
      {units.map((u, n) => {
        const flip = n % 2 === 1;
        const solved = u.items.filter((p) => p.solved).length;
        const [mood, toy] = SCENES[n % SCENES.length] ?? ['wave', 'coin'];
        return (
          <section key={u.name} aria-label={u.name} className="pb-14">
            <header
              className={`slab sticky top-2 z-20 flex items-stretch rounded-2xl ${COATS[n % 3]?.banner}`}
            >
              <div className="min-w-0 flex-1 px-5 py-3.5">
                <p className="text-[13px] font-semibold opacity-75">
                  Unit {n + 1} · {solved} of {u.items.length}
                </p>
                <h2 className="truncate text-[1.45rem] leading-tight font-extrabold">{u.name}</h2>
              </div>
              <button
                type="button"
                onClick={() => onOpen(u.name)}
                aria-label={`All ${u.items.length} problems in ${u.name}`}
                className="grid w-16 shrink-0 place-items-center rounded-r-2xl border-l-2 border-current/15 transition-colors hover:bg-white/10"
              >
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  className="size-7"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.200"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d={PICTURES[u.name]} />
                </svg>
              </button>
            </header>
            <ol className="relative mt-[5.600rem] grid justify-items-center gap-9">
              {u.stops.map((s, i) => {
                const x = swing(i, flip);
                return (
                  <li
                    key={s.id}
                    data-stop
                    data-here={s.id === now || undefined}
                    className={`relative grid w-full justify-items-center ${open === s.id ? 'z-10' : ''}`}
                    style={{ ['--x' as string]: `${x * 2.7}rem` }}
                  >
                    <StopFace
                      stop={s}
                      unit={u.name}
                      now={s.id === now}
                      open={open === s.id}
                      onPress={() => {
                        (open === s.id ? sounds.close : sounds.open)();
                        setOpen(open === s.id ? undefined : s.id);
                      }}
                    />
                    <StopCard
                      stop={s}
                      unit={u.name}
                      open={open === s.id}
                      parts={u.stops}
                      first={next}
                    />
                  </li>
                );
              })}
              {/* Someone to walk past, on the side the path swings away from. */}
              <li
                aria-hidden="true"
                className={`pointer-events-none absolute top-[7.500rem] flex items-end ${flip ? 'left-0 flex-row-reverse' : 'right-0'} max-sm:scale-90 ${flip ? 'origin-bottom-left' : 'origin-bottom-right'}`}
              >
                <span
                  className={`scene mb-2 block [transform-style:preserve-3d] ${flip ? '-ml-5' : '-mr-5'}`}
                >
                  <span
                    className="block"
                    style={{
                      transform: `rotateY(${flip ? 28 : -28}deg)`,
                      transformStyle: 'preserve-3d',
                    }}
                  >
                    <Toy name={toy} className="w-12" />
                  </span>
                </span>
                <Pip
                  mood={mood}
                  mic={mood === 'cheer'}
                  look={flip ? 0.7 : -0.7}
                  className="size-36"
                />
              </li>
            </ol>
          </section>
        );
      })}
      <button
        type="button"
        data-shown={away !== undefined || undefined}
        tabIndex={away ? 0 : -1}
        aria-label="Go back to where you are"
        onClick={() => {
          document.querySelector('[data-here]')?.scrollIntoView({
            block: 'center',
            behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
          });
        }}
        className="way-back key fixed right-4 bottom-24 z-30 grid size-14 place-items-center text-pip-text sm:right-8 sm:bottom-8"
      >
        <Arrow className={`size-7 ${away === 'up' ? '-rotate-90' : 'rotate-90'}`} />
      </button>
    </div>
  );
}

function StopFace({
  stop: s,
  unit,
  now,
  open,
  onPress,
}: {
  stop: Stop;
  unit: Pattern;
  now: boolean;
  open: boolean;
  onPress: () => void;
}) {
  const done = s.kind === 'lesson' ? s.items.every((p) => p.solved) : s.kind === 'trophy' && s.done;
  const begun = s.kind === 'lesson' && s.items.some((p) => p.solved);
  const name =
    s.kind === 'lesson'
      ? `${unit}, part ${s.part}${done ? ', done' : ''}`
      : s.kind === 'game'
        ? `Little game: ${GAMES[s.game].name}`
        : `${unit} trophy${s.done ? ', won' : ''}`;
  let face: ReactNode;
  if (s.kind === 'game') face = <Piece name={TOY[s.game]} className="size-10" />;
  else if (s.kind === 'trophy')
    face = <Piece name="star" className={`size-12 ${s.done ? '' : 'opacity-35 grayscale'}`} />;
  else
    face = done ? (
      <Check className="size-9 [stroke-width:3.500]" />
    ) : (
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-9" fill="currentColor">
        <path d={STAR} />
      </svg>
    );
  const coat = done
    ? 'bg-[#ffc233] text-white [--edge:#d99412]'
    : now || begun
      ? 'bg-pip text-white [--edge:var(--pip-edge)]'
      : s.kind === 'game'
        ? 'bg-sky text-ink [--edge:#8fb0ee]'
        : 'bg-raised text-faint [--edge:var(--thick)]';
  return (
    <span className="relative" style={{ translate: 'var(--x)' }}>
      {now && !open && (
        <span
          aria-hidden="true"
          className="bob absolute -top-[3.650rem] left-1/2 z-10 -ml-14 w-28 rounded-xl border-2 border-line bg-bg py-1.5 text-center font-display text-base font-extrabold text-pip-text after:absolute after:-bottom-[8px] after:left-1/2 after:size-3 after:-translate-x-1/2 after:rotate-45 after:border-r-2 after:border-b-2 after:border-line after:bg-bg"
        >
          {begun ? 'Continue' : 'Start'}
        </span>
      )}
      {now && s.kind === 'lesson' && <Ring items={s.items} />}
      <button
        type="button"
        aria-label={name}
        aria-expanded={open}
        onClick={onPress}
        className={`stop-disc relative grid h-[4.250rem] w-[4.750rem] place-items-center rounded-[50%] ${coat}`}
      >
        {/* A streak of light, so it reads as something solid. */}
        <span
          className={`stop-shine ${done || now || begun || s.kind === 'game' ? '' : 'opacity-30'}`}
          aria-hidden="true"
        />
        <span className="relative">{face}</span>
      </button>
    </span>
  );
}

/** transitions.dev: menu dropdown. It grows from the stop that was pressed. */
function StopCard({
  stop: s,
  unit,
  open,
  parts,
  first,
}: {
  stop: Stop;
  unit: Pattern;
  open: boolean;
  parts: Stop[];
  first: string;
}) {
  const [state, setState] = useState<'shut' | 'open' | 'closing'>('shut');
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open) {
      // One frame in its small shape first, so there is something to grow from.
      const frame = requestAnimationFrame(() => {
        setState('open');
        const r = box.current?.getBoundingClientRect();
        const low = innerHeight - (innerWidth < 640 ? 92 : 20);
        if (r && r.bottom > low) scrollBy({ top: r.bottom - low, behavior: 'smooth' });
      });
      return () => cancelAnimationFrame(frame);
    }
    setState((was) => (was === 'open' ? 'closing' : 'shut'));
    const close =
      Number.parseFloat(
        getComputedStyle(document.documentElement).getPropertyValue('--dropdown-close-dur'),
      ) || 150;
    const t = setTimeout(() => setState('shut'), close);
    return () => clearTimeout(t);
  }, [open]);
  if (!open && state === 'shut') return null;
  const lessons = parts.filter((p) => p.kind === 'lesson').length;
  const todo = s.kind === 'lesson' ? s.items.filter((p) => !p.solved) : [];
  const next =
    s.kind === 'lesson' ? (todo.find((p) => p.slug === first) ?? todo[0] ?? s.items[0]) : undefined;
  const big = 'btn btn-white mt-4 h-12 w-full rounded-2xl text-base';
  return (
    <div
      ref={box}
      data-origin="top-center"
      className={`t-dropdown stop-card absolute top-[calc(100%+1.350rem)] w-[19rem] rounded-2xl bg-pip px-5 py-4 text-white ${state === 'open' ? 'is-open' : state === 'closing' ? 'is-closing' : ''}`}
    >
      {s.kind === 'lesson' && (
        <>
          <p className="font-display text-xl leading-tight font-extrabold">{unit}</p>
          <p className="text-white/80">
            Part {s.part} of {lessons}
          </p>
          <ul className="mt-2.5 grid gap-0.5">
            {s.items.map((p) => (
              <li key={p.slug}>
                <Link
                  href={`/problems/${p.slug}`}
                  className="-mx-2 flex items-center gap-2.5 rounded-lg px-2 py-1.5 transition-colors hover:bg-white/12"
                >
                  <span
                    className={`grid size-5 shrink-0 place-items-center rounded-full ${p.solved ? 'bg-[#ffc233] text-ink' : 'border-2 border-white/40'}`}
                  >
                    {p.solved && <Check className="size-3.5 [stroke-width:3]" />}
                    <span className="sr-only">{p.solved ? 'Solved' : 'Not solved yet'}</span>
                  </span>
                  <span className="min-w-0 flex-1 truncate">{p.title}</span>
                  <span className="text-[13px] text-white/75">{p.difficulty}</span>
                </Link>
              </li>
            ))}
          </ul>
          {next && (
            <Link href={`/problems/${next.slug}`} className={big}>
              {s.items.every((p) => p.solved) ? 'Practise again' : 'Start'}
            </Link>
          )}
        </>
      )}
      {s.kind === 'game' && (
        <>
          <p className="font-display text-xl leading-tight font-extrabold">{GAMES[s.game].name}</p>
          <p className="mt-0.5 text-white/85">{GAMES[s.game].about}</p>
          <Link href={`/games/${s.game}`} className={big}>
            Play
          </Link>
        </>
      )}
      {s.kind === 'trophy' && (
        <>
          <p className="font-display text-xl leading-tight font-extrabold">
            {s.done ? 'Unit finished' : 'The end of the unit'}
          </p>
          <p className="mt-0.5 text-white/85">
            {s.done
              ? `You solved everything in ${unit}.`
              : `${s.left} ${s.left === 1 ? 'problem' : 'problems'} left until this star is yours.`}
          </p>
        </>
      )}
    </div>
  );
}
