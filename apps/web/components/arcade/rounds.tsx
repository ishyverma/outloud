'use client';
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { STEPS } from '@/lib/arcade/bank';
import type { Move, Round } from '@/lib/arcade/rounds';
import { sounds } from '@/lib/sounds';
import { Gl, useLatest } from '../gl';
import { Box } from './solid';

export interface RoundProps<K extends Round['kind']> {
  round: Extract<Round, { kind: K }>;
  /** Called once. `note` replaces "Not quite" when there is something better to say. */
  done: (right: boolean, note?: string) => void;
}
/** Games with several taps forgive this many. */
const SLIPS = 1;

/** The keys 1 to 9 press the buttons in order. */
function useKeys(press: (i: number) => void) {
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || !/^[1-9]$/.test(e.key)) return;
      press(Number(e.key) - 1);
    };
    addEventListener('keydown', on);
    return () => removeEventListener('keydown', on);
  });
}

const mono = 'font-mono text-[13px] sm:text-[14px]';
const indent = (line: string) => line.length - line.trimStart().length;
/** A line of code that wraps under itself, not under the margin. */
function Line({ text, children }: { text: string; children?: ReactNode }) {
  return (
    <span
      className="block text-left whitespace-pre-wrap [overflow-wrap:anywhere]"
      style={{ paddingLeft: `${indent(text) + 2}ch`, textIndent: '-2ch' }}
    >
      {text.trimStart()}
      {children}
    </span>
  );
}

export function MatchRound({ round, done }: RoundProps<'match'>) {
  const [held, setHeld] = useState<{ side: 0 | 1; text: string }>();
  const [gone, setGone] = useState<string[]>([]);
  const [wrong, setWrong] = useState<string[]>([]);
  const slips = useRef(0);
  const sides = [round.cues, round.answers] as const;
  function tap(side: 0 | 1, text: string) {
    if (gone.includes(text)) return;
    if (!held || held.side === side) {
      sounds.tap();
      setWrong([]);
      return setHeld(held?.text === text ? undefined : { side, text });
    }
    const [cue, answer] = side ? [held.text, text] : [text, held.text];
    setHeld(undefined);
    if (round.pairs.some((p) => p[0] === cue && p[1] === answer)) {
      const now = [...gone, cue, answer];
      setGone(now);
      setWrong([]);
      sounds.right(now.length / 2);
      if (now.length === round.pairs.length * 2)
        setTimeout(() => done(slips.current <= SLIPS, 'All matched, with a few slips'), 520);
      return;
    }
    slips.current++;
    sounds.slip();
    setWrong([cue, answer]);
    setTimeout(() => setWrong([]), 450);
  }
  return (
    <div className="grid grid-cols-[1.35fr_1fr] gap-2.5 sm:gap-4">
      {sides.map((list, side) => (
        <div key={side === 0 ? 'cues' : 'answers'} className="grid auto-rows-fr gap-3">
          {list.map((text) => (
            <button
              key={text}
              type="button"
              disabled={gone.includes(text)}
              aria-pressed={held?.text === text}
              data-state={
                gone.includes(text)
                  ? 'gone'
                  : wrong.includes(text)
                    ? 'wrong'
                    : held?.text === text
                      ? 'held'
                      : undefined
              }
              onClick={() => tap(side as 0 | 1, text)}
              className={`key min-h-16 px-3 py-2 leading-snug sm:px-4 ${side ? 'font-semibold' : 'text-left'}`}
            >
              {text}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}

export function BugRound({ round, done }: RoundProps<'bug'>) {
  const [pick, setPick] = useState<number>();
  const { bug } = round;
  const over = pick !== undefined;
  return (
    <div className="overflow-hidden rounded-[1.4rem] border-2 border-line bg-panel py-2">
      {bug.lines.map((line, i) => {
        const guilty = i === bug.bug;
        return (
          <button
            key={i}
            type="button"
            disabled={over}
            onClick={() => {
              setPick(i);
              done(guilty, `It was line ${bug.bug + 1}`);
            }}
            aria-label={`Line ${i + 1}: ${line.trim()}`}
            className={`${mono} group flex w-full gap-3 px-3 py-[5px] sm:px-5 ${over ? '' : 'hover:bg-raised active:bg-raised'} ${pick === i && !guilty ? 'shake bg-bad-tint text-bad' : ''}`}
          >
            <span className="w-5 shrink-0 text-right text-faint tabular-nums">{i + 1}</span>
            {guilty ? (
              // The broken line turns over, and the right one is on its back.
              <span className="flip flip-x flex-1 rounded-lg" data-up={over || undefined}>
                <span className="flip-in rounded-lg">
                  <span className="relative! w-full">
                    <span className="w-full">
                      <Line
                        text={line.length >= bug.fix.length ? line : line.padEnd(bug.fix.length)}
                      />
                    </span>
                  </span>
                  <span className="up w-full bg-pip px-2 text-white">
                    <span className="w-full">
                      <Line text={bug.fix} />
                    </span>
                  </span>
                </span>
              </span>
            ) : (
              <span className="flex-1">
                <Line text={line} />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function OrderRound({ round, done }: RoundProps<'order'>) {
  const { program, tiles } = round;
  const [placed, setPlaced] = useState<number[]>([]);
  const [over, setOver] = useState(false);
  const [tried, setTried] = useState<number[]>([]);
  const root = useRef<HTMLDivElement>(null);
  const was = useRef(new Map<string, DOMRect>());

  // Every tile glides from where it was to where it is now.
  const remember = () => {
    for (const el of root.current?.querySelectorAll<HTMLElement>('[data-tile]') ?? [])
      was.current.set(el.dataset.tile as string, el.getBoundingClientRect());
  };
  useLayoutEffect(() => {
    if (!was.current.size || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    for (const el of root.current?.querySelectorAll<HTMLElement>('[data-tile]') ?? []) {
      const from = was.current.get(el.dataset.tile as string);
      const to = el.getBoundingClientRect();
      if (!from) continue;
      const [x, y] = [from.x - to.x, from.y - to.y];
      if (Math.abs(x) + Math.abs(y) < 2) continue;
      el.animate(
        [
          { transform: `translate(${x}px, ${y}px)`, zIndex: 5 },
          {
            transform: `translate(${x * 0.3}px, ${y * 0.3}px) scale(1.04) rotate(${y > 0 ? -2.5 : 2.5}deg)`,
            zIndex: 5,
            offset: 0.45,
          },
          { transform: 'none', zIndex: 5 },
        ],
        { duration: 300, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
      );
    }
    was.current.clear();
  });
  const move = (next: number[]) => {
    remember();
    if (next.length > placed.length) sounds.flip();
    else sounds.close();
    setPlaced(next);
  };
  const left = tiles.filter((t) => !placed.includes(t));
  function check() {
    const right = placed.every((t, i) => t === i);
    remember();
    setTried(placed);
    // If it was wrong, the tiles walk to where they belong.
    setPlaced(program.lines.map((_, i) => i));
    setOver(true);
    done(right, 'Watch where they go');
  }
  const tile = (t: number, inside: boolean) => (
    <button
      key={t}
      type="button"
      data-tile={t}
      disabled={over}
      data-state={over ? (tried[t] === t ? 'right' : 'wrong') : undefined}
      onClick={() => move(inside ? placed.filter((p) => p !== t) : [...placed, t])}
      className={`key ${mono} relative w-full px-3 py-2.5 disabled:animate-none!`}
    >
      <Line
        text={inside ? (program.lines[t] as string).slice(4) : (program.lines[t] as string).trim()}
      />
    </button>
  );
  return (
    <div ref={root}>
      <div className="rounded-[1.4rem] border-2 border-line bg-panel p-3 sm:p-4">
        <p className={`${mono} px-1 pb-2.5 text-soft`}>{program.head}</p>
        <div className="grid min-h-14 gap-2 pl-4 sm:pl-8">
          {placed.map((t) => tile(t, true))}
          {!placed.length && (
            <p className="grid h-12 place-items-center rounded-2xl border-2 border-dashed border-line text-[14px] text-soft">
              Tap the line that comes first
            </p>
          )}
        </div>
      </div>
      {/* A taken tile leaves its place empty, so the others never move under your finger. */}
      <div className="mt-4 grid gap-2.5">
        {!over &&
          tiles.map((t) => (
            <div key={t} className="grid">
              <span className="hole rounded-[1.1rem] bg-raised [grid-area:1/1]" />
              {left.includes(t) && (
                <span className="relative z-1 block [grid-area:1/1]">{tile(t, false)}</span>
              )}
              {!left.includes(t) && (
                <span className={`${mono} invisible block border-2 px-3 py-2.5 [grid-area:1/1]`}>
                  <Line text={(program.lines[t] as string).trim()} />
                </span>
              )}
            </div>
          ))}
      </div>
      {!left.length && !over && (
        <button
          type="button"
          className="arrive btn btn-pip mt-4 h-13 w-full rounded-2xl text-base"
          onClick={check}
        >
          Run it
        </button>
      )}
    </div>
  );
}

export function FindRound({ round, done }: RoundProps<'find'>) {
  const { cards, target, flips } = round;
  const [up, setUp] = useState<number[]>([]);
  const [over, setOver] = useState(false);
  const at = cards.indexOf(target);
  const seen = up.map((i) => cards[i] as number);
  // What the turned cards already rule out.
  const low = Math.max(-1, ...up.filter((i) => (cards[i] as number) < target));
  const high = Math.min(cards.length, ...up.filter((i) => (cards[i] as number) > target));
  const last = seen.at(-1);
  function turn(i: number) {
    if (over || up.includes(i)) return;
    const now = [...up, i];
    setUp(now);
    if (i === at || now.length === flips) {
      setOver(true);
      if (i === at) sounds.right(3);
      setTimeout(() => {
        // Out of flips: show where it was hiding.
        if (i !== at) setUp([...now, at]);
        done(i === at, 'Out of flips');
      }, 750);
    } else sounds.flip();
  }
  return (
    <div>
      <div className="flex items-end justify-between gap-4">
        <p>
          <span className="block text-soft">Find</span>
          <span className="font-display text-6xl leading-[0.9] font-extrabold tracking-[-0.04em] tabular-nums">
            {target}
          </span>
        </p>
        <p className="text-right" aria-live="polite">
          <span className="flex justify-end gap-1.5">
            <span className="sr-only">{Math.max(0, flips - up.length)} flips left</span>
            {Array.from({ length: flips }, (_, i) => (
              <span
                key={i}
                className={`size-3.5 rounded-full transition-colors ${i < flips - up.length ? 'bg-pip' : 'bg-raised'}`}
              />
            ))}
          </span>
          <span className="mt-2 block font-medium">
            {last === undefined || over
              ? 'Smallest to biggest'
              : last < target
                ? `${last} is too small`
                : `${last} is too big`}
          </span>
        </p>
      </div>
      <div className="mt-6 grid grid-cols-5 gap-2.5 sm:gap-3">
        {cards.map((n, i) => {
          const shown = up.includes(i);
          const out = !shown && (i < low || i > high);
          return (
            <button
              key={n}
              type="button"
              disabled={shown || out || over}
              data-up={shown || undefined}
              data-out={out || undefined}
              data-found={(shown && i === at) || undefined}
              aria-label={shown ? `Card ${i + 1}: ${n}` : `Card ${i + 1}`}
              onClick={() => turn(i)}
              className="card flip aspect-[4/5] sm:aspect-[6/5]"
            >
              <span className="flip-in rounded-[inherit]">
                <span className="border-2 border-[#1c3390] bg-pip shadow-[0_4px_0_#1a3dc4]">
                  <span className="grid size-[62%] place-items-center rounded-xl border-2 border-white/25 font-display text-[13px] font-bold text-white/70">
                    {i + 1}
                  </span>
                </span>
                <span
                  className={`up border-2 font-display text-[clamp(1.2rem,5vw,1.9rem)] font-extrabold tracking-[-0.03em] tabular-nums ${i === at ? 'border-[#c98a12] bg-[#ffc233] text-ink' : 'border-line bg-bg'}`}
                >
                  {n}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

const PAINT: Record<string, string> = { '(': '#5d8cff', '[': '#ffc233', '{': '#ff8fb0' };
const SHUT: Record<string, string> = { '(': ')', '[': ']', '{': '}' };
const MOVES: [Move, string][] = [
  ['push', 'Push it'],
  ['pop', 'Pop the top'],
  ['broken', "Doesn't fit"],
];
export function StackRound({ round, done }: RoundProps<'stack'>) {
  const { text, moves } = round;
  const [at, setAt] = useState(0);
  const [blocks, setBlocks] = useState<{ id: number; c: string; level: number; gone?: boolean }[]>(
    [],
  );
  const [no, setNo] = useState(0);
  const [over, setOver] = useState(false);
  const slips = useRef(0);
  const live = blocks.filter((b) => !b.gone);
  const c = text[at];
  const scene = useLatest({
    blocks: live.map((b) => ({
      id: b.id,
      c: b.c,
      pair: SHUT[b.c] ?? '',
      color: PAINT[b.c] ?? '#5d8cff',
    })),
    slips: no,
  });
  function go(move: Move) {
    if (over || !c) return;
    if (move !== moves[at]) {
      slips.current++;
      sounds.slip();
      setNo((n) => n + 1);
      if (slips.current > SLIPS) {
        setOver(true);
        const should = MOVES.find((m) => m[0] === moves[at])?.[1].toLowerCase();
        done(false, `Here it was: ${should}`);
      }
      return;
    }
    if (move === 'push') {
      sounds.drop();
      setBlocks([...live, { id: at, c, level: live.length }]);
    } else if (move === 'pop') {
      sounds.right(Math.min(8, at));
      setBlocks(live.map((b, i) => (i === live.length - 1 ? { ...b, gone: true } : b)));
    }
    if (at + 1 === text.length) {
      setOver(true);
      setTimeout(() => done(true), 550);
    }
    setAt(at + 1);
  }
  useKeys((i) => {
    const m = MOVES[i];
    if (m) go(m[0]);
  });
  return (
    <div>
      <div className="grid grid-cols-[1fr_auto] items-center gap-4">
        <div>
          <p className="text-soft">Next bracket</p>
          <p
            key={`${at}-${no}`}
            className={`font-mono text-[6.5rem] leading-none font-bold sm:text-[8rem] ${no ? 'shake' : 'round-in'}`}
          >
            {c ?? '✓'}
          </p>
          <p className="mt-3 flex gap-1 font-mono text-xl sm:gap-2" aria-hidden="true">
            {text.map((t, i) => (
              <span
                key={i}
                className={`transition-opacity ${i === at ? 'font-bold' : i < at ? 'opacity-25' : 'opacity-60'}`}
              >
                {t}
              </span>
            ))}
          </p>
        </div>
        <div className="relative h-72 w-40 sm:w-56">
          <Gl
            className="pointer-events-none absolute -inset-x-28 -top-14 -bottom-8"
            beat={`${at}-${no}`}
            load={async () => (await import('@/lib/gl/tower-scene')).tower(scene)}
          >
            <div className="scene absolute inset-x-28 top-14 bottom-8 grid place-items-end justify-center pr-3 pb-8 ">
              <div className="tower relative h-[3.6rem] w-24">
                <span className="block absolute inset-x-[-14px] -bottom-3 [transform-style:preserve-3d]">
                  <Box w="124px" h="12px" d="124px" color="#c5d8ff" />
                </span>
                {blocks.map((b, i) => (
                  <span
                    key={b.id}
                    className="brick"
                    data-gone={b.gone || undefined}
                    data-no={(no > 0 && i === live.length - 1) || undefined}
                    style={{ ['--n' as string]: b.level }}
                  >
                    <Box w="96px" h="58px" d="96px" color={PAINT[b.c] ?? '#5d8cff'}>
                      <span className="font-mono text-3xl font-bold text-ink">
                        {b.c}
                        <span className="opacity-30">{SHUT[b.c]}</span>
                      </span>
                    </Box>
                  </span>
                ))}
              </div>
            </div>
          </Gl>
        </div>
      </div>
      <p className="sr-only" aria-live="polite">
        {live.length ? `On top: ${live.at(-1)?.c}` : 'The stack is empty'}
      </p>
      <div className="mt-6 grid grid-cols-3 gap-2.5 sm:gap-3">
        {MOVES.map(([m, name]) => (
          <button
            key={m}
            type="button"
            disabled={over}
            onClick={() => go(m)}
            className="key h-16 font-semibold"
          >
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}

export function WalkRound({ round, done }: RoundProps<'walk'>) {
  const { nodes, order } = round;
  const [seen, setSeen] = useState<string[]>([]);
  const [no, setNo] = useState<string>();
  const [over, setOver] = useState(false);
  const slips = useRef(0);
  const deep = Math.max(...nodes.map((n) => n.y));
  const left = (n: { x: number }) => `${((n.x + 0.5) / nodes.length) * 100}%`;
  const top = (n: { y: number }) => `${((n.y + 0.5) / (deep + 1)) * 100}%`;
  function visit(id: string) {
    if (over || seen.includes(id)) return;
    if (id !== order[seen.length]) {
      slips.current++;
      sounds.slip();
      setNo(id);
      setTimeout(() => setNo(undefined), 320);
      if (slips.current > SLIPS) {
        setOver(true);
        const should = order[seen.length];
        done(false, `${should} was next`);
        // Then walk the rest of the way, so the right order is what stays in mind.
        order.slice(seen.length).forEach((rest, i) => {
          setTimeout(() => setSeen((s) => (s.includes(rest) ? s : [...s, rest])), 260 * (i + 1));
        });
      }
      return;
    }
    const now = [...seen, id];
    setSeen(now);
    sounds.right(now.length);
    if (now.length === order.length) {
      setOver(true);
      setTimeout(() => done(true), 500);
    }
  }
  return (
    <div>
      <div className="scene">
        <div className="tabletop relative mx-[5%]" style={{ height: `${(deep + 1) * 6.4}rem` }}>
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="absolute inset-0 size-full"
          >
            {nodes.flatMap((n) =>
              [n.left, n.right].flatMap((to) => {
                const m = nodes.find((x) => x.id === to);
                if (!m) return [];
                const line = {
                  x1: Number.parseFloat(left(n)),
                  y1: Number.parseFloat(top(n)),
                  x2: Number.parseFloat(left(m)),
                  y2: Number.parseFloat(top(m)),
                };
                const lit = seen.includes(n.id) && seen.includes(m.id);
                return [
                  <line
                    key={`${n.id}${m.id}`}
                    {...line}
                    stroke="var(--line)"
                    strokeWidth="7"
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                  />,
                  <line
                    key={`${n.id}${m.id}-lit`}
                    {...line}
                    className="wire"
                    stroke="var(--pip)"
                    strokeWidth="7"
                    vectorEffect="non-scaling-stroke"
                    opacity={lit ? 1 : 0}
                  />,
                ];
              }),
            )}
          </svg>
          {nodes.map((n) => {
            const step = seen.indexOf(n.id);
            return (
              <button
                key={n.id}
                type="button"
                onClick={() => visit(n.id)}
                disabled={over || step >= 0}
                data-on={step >= 0 || undefined}
                data-no={no === n.id || undefined}
                aria-label={step >= 0 ? `${n.id}, visited number ${step + 1}` : `Visit ${n.id}`}
                className="disc font-display text-2xl font-extrabold"
                style={{ left: left(n), top: top(n) }}
              >
                {n.id}
                {step >= 0 && (
                  <span className="absolute -top-2 -right-2 grid size-6 place-items-center rounded-full bg-[#ffc233] font-sans text-[13px] font-bold text-ink">
                    {step + 1}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
      <ol aria-label="Visited so far" className="mt-2 flex justify-center gap-1.5">
        {order.map((_, i) => (
          <li
            key={i}
            className={`grid size-9 place-items-center rounded-xl font-display text-lg font-bold ${seen[i] ? 'score-pop bg-sky text-ink' : 'border-2 border-dashed border-line'}`}
          >
            {seen[i]}
          </li>
        ))}
      </ol>
    </div>
  );
}

export function RaceRound({ round, done }: RoundProps<'race'>) {
  const { code, options, answer } = round;
  const [pick, setPick] = useState<string>();
  const choose = (o?: string) => {
    if (pick || !o) return;
    setPick(o);
    done(o === answer, `It's ${answer}`);
  };
  useKeys((i) => choose(options[i]));
  return (
    <div>
      <pre
        className={`${mono} overflow-x-auto rounded-[1.4rem] border-2 border-line bg-panel px-5 py-4 leading-relaxed text-code`}
      >
        {code}
      </pre>
      {pick && (
        <div className="mt-5">
          <p className="text-soft">Steps for 16 things</p>
          <div className="scene mt-1 flex h-52 items-end justify-around px-3 pb-1">
            {options.map((o, i) => (
              <span
                key={o}
                className="grid justify-items-center gap-3 [transform-style:preserve-3d]"
              >
                <span className="font-semibold tabular-nums">{STEPS[o].toLocaleString('en')}</span>
                <span
                  className="sprout block [transform-style:preserve-3d]"
                  style={{ ['--i' as string]: i }}
                >
                  <span
                    className="block"
                    style={{
                      transformStyle: 'preserve-3d',
                      transform: 'rotateX(-14deg) rotateY(-26deg)',
                    }}
                  >
                    <Box
                      w="46px"
                      h={`${14 + Math.log2(STEPS[o]) * 8}px`}
                      d="46px"
                      color={o === answer ? '#2f62ff' : '#b3ccff'}
                    />
                  </span>
                </span>
              </span>
            ))}
          </div>
        </div>
      )}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {options.map((o) => (
          <button
            key={o}
            type="button"
            disabled={Boolean(pick)}
            onClick={() => choose(o)}
            data-state={pick && o === answer ? 'right' : pick === o ? 'wrong' : undefined}
            className="key h-16 text-lg font-semibold"
          >
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}
