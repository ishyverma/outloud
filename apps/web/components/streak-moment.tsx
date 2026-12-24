'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { flame } from '@/lib/flame';
import { sounds } from '@/lib/sounds';
import { BEATS, flameAt, sparksAt, trailAt } from '@/lib/streak-story';
import { FlameLayers } from './flame';
import { Pip } from './pip';
import { WeekBar } from './week-bar';

type Rgb = readonly [number, number, number];
const COLD: Rgb[] = [
  [201, 204, 216],
  [169, 173, 189],
  [169, 173, 189],
  [139, 144, 163],
];
const HOT: Rgb[] = [
  [255, 210, 31],
  [255, 63, 78],
  [255, 154, 10],
  [255, 250, 240],
];
/** On a big day the page itself is orange, so the flame turns paler to stand out. */
const PALE: Rgb[] = [
  [255, 236, 92],
  [255, 122, 26],
  [255, 176, 32],
  [255, 253, 246],
];
const blend = (a: Rgb, b: Rgb, k: number) =>
  `rgb(${a.map((v, i) => Math.round(v + ((b[i] ?? 0) - v) * k)).join(' ')})`;
const SPARKS = 60;
const TINT = ['#ffd21f', '#ff8a14', '#ff3f4e'];

/**
 * The day the streak grows. It waits, catches fire in the air, lands on the number
 * and turns it over. The whole drawing is worked out from one clock, so a slow
 * phone drops frames and never falls behind the sound.
 */
export function StreakMoment({
  days,
  big,
  week,
  words,
  say,
  onEnd,
}: {
  days: number;
  big: boolean;
  week: { day: string; active: boolean; saved: boolean }[];
  /** Under the week. */
  words: string;
  /** What Pip says. */
  say: string;
  onEnd: () => void;
}) {
  const id = `sm${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const svg = useRef<SVGSVGElement>(null);
  const [beat, setBeat] = useState<'cold' | 'landed' | 'words' | 'week' | 'token' | 'done'>('cold');
  const ended = useRef(onEnd);
  ended.current = onEnd;

  useEffect(() => {
    const root = svg.current;
    if (!root) return;
    const part = (n: string) => root.querySelector<SVGElement>(`[data-f="${n}"]`);
    const el = {
      all: part('all'),
      outer: part('outer'),
      middle: part('middle'),
      heart: part('heart'),
      top: part('top'),
      low: part('low'),
      shadow: part('shadow'),
      trail: [part('trail-0'), part('trail-1')],
      rings: [part('ring-0'), part('ring-1'), part('ring-2')],
      sparks: [...root.querySelectorAll<SVGElement>('[data-f="spark"]')],
    };
    const hot = big ? PALE : HOT;
    const draw = (t: number) => {
      const p = flameAt(t, big);
      const f = flame(p.shape);
      el.outer?.setAttribute('d', f.outer);
      el.middle?.setAttribute('d', f.middle);
      el.heart?.setAttribute('d', f.heart);
      const [a, b, c, d] = [0, 1, 2, 3].map((i) => blend(COLD[i] as Rgb, hot[i] as Rgb, p.lit)) as [
        string,
        string,
        string,
        string,
      ];
      el.outer?.setAttribute('fill', a);
      el.outer?.setAttribute('stroke', a);
      el.top?.setAttribute('stop-color', b);
      el.low?.setAttribute('stop-color', c);
      el.heart?.setAttribute('fill', d);
      el.heart?.setAttribute('stroke', d);
      el.all?.setAttribute(
        'transform',
        // It turns around its middle, not around its foot.
        `translate(${p.x.toFixed(1)} ${(-p.y).toFixed(1)}) rotate(${p.turn.toFixed(1)} 0 -90) scale(${p.size.toFixed(3)})`,
      );
      el.shadow?.setAttribute('rx', (84 * p.shadow).toFixed(1));
      el.shadow?.setAttribute('opacity', (0.16 + 0.22 * p.lit).toFixed(2));
      const trail = trailAt(t, big);
      el.trail.forEach((x, i) => {
        x?.setAttribute('d', trail[i] ?? '');
      });
      // Sound waves, the way a speaker would draw them.
      el.rings.forEach((x, i) => {
        const k = p.shock - i * 0.2;
        const on = p.shock >= 0 && k > 0 && k < 1;
        x?.setAttribute('opacity', on ? ((1 - k) ** 1.3 * 0.75).toFixed(2) : '0');
        if (!on) return;
        const r = 70 + 270 * (1 - (1 - k) ** 2.4);
        x?.setAttribute('d', `M${-r} 0A${r} ${r * 0.82} 0 0 1 ${r} 0`);
        x?.setAttribute('stroke-width', (26 * (1 - k) + 1).toFixed(1));
      });
      const sparks = sparksAt(t, big);
      el.sparks.forEach((x, i) => {
        const s = sparks[i];
        x.setAttribute('opacity', s ? '1' : '0');
        if (!s) return;
        x.setAttribute(
          'transform',
          `translate(${s.x.toFixed(1)} ${s.y.toFixed(1)}) rotate(${s.turn.toFixed(0)}) scale(${s.r.toFixed(1)})`,
        );
        x.setAttribute('fill', big ? '#fff3b0' : (TINT[s.kind] as string));
      });
    };
    const beats = [
      [BEATS.land + 0.02, 'landed'],
      [BEATS.words, 'words'],
      [BEATS.week, 'week'],
      [BEATS.token, 'token'],
      [BEATS.stamp, 'done'],
    ] as const;
    const reached = (t: number) => {
      const now = beats.findLast(([at]) => t >= at)?.[1];
      if (now) setBeat(now);
    };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      draw(60);
      setBeat('done');
      ended.current();
      return;
    }
    sounds.streak(big);
    const from = performance.now();
    let frame = 0;
    let over = false;
    const tick = () => {
      const t = (performance.now() - from) / 1000;
      draw(t);
      if (!over) reached(t);
      if (!over && t > BEATS.end) {
        over = true;
        ended.current();
      }
      frame = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(frame);
  }, [big]);

  const at = ['cold', 'landed', 'words', 'week', 'token', 'done'].indexOf(beat);
  return (
    <section
      className="streak-moment relative grid justify-items-center"
      data-beat={beat}
      data-big={big || undefined}
    >
      {big && <span className="streak-flood" aria-hidden="true" />}
      <div className="relative h-[17rem] w-full">
        <svg
          ref={svg}
          viewBox="-240 -360 480 400"
          aria-hidden="true"
          className="absolute bottom-0 left-1/2 w-[23rem] -translate-x-1/2 overflow-visible"
        >
          {[0, 1, 2].map((i) => (
            <path
              key={i}
              data-f={`ring-${i}`}
              fill="none"
              stroke={big ? '#fff3b0' : '#ffd21f'}
              strokeLinecap="round"
              opacity="0"
            />
          ))}
          <ellipse data-f="shadow" cy="9" rx="84" ry="16" fill={big ? '#b34700' : '#ffb400'} />
          {[0, 1].map((i) => (
            <path
              key={i}
              data-f={`trail-${i}`}
              fill={big ? '#fff3b0' : '#ffd21f'}
              stroke={big ? '#fff3b0' : '#ffd21f'}
              strokeWidth="4"
              strokeLinejoin="round"
            />
          ))}
          <g data-f="all">
            <FlameLayers id={id} lit={false} />
          </g>
          {Array.from({ length: SPARKS }, (_, i) => (
            <rect key={i} data-f="spark" x="-1" y="-1" width="2" height="2" rx=".5" opacity="0" />
          ))}
        </svg>
        {/* Pip only comes over once it is safe. */}
        <span className="streak-pip" aria-hidden="true">
          <Pip mood={big ? 'cheer' : 'happy'} mic={big} look={-0.8} className="size-36" />
        </span>
        <p className="streak-say hug-say" aria-hidden={at < 5}>
          {say}
        </p>
      </div>
      <h1 className="streak-count mt-2">
        <span className="sr-only">{days} day streak</span>
        <Count from={days - 1} to={days} on={at >= 1} />
        <span aria-hidden="true" className="streak-label">
          day streak{big ? '!' : ''}
        </span>
      </h1>
      <div className="streak-week mt-6 w-full max-w-md rounded-[1.4rem] border-2 px-4 pt-4 pb-5">
        <WeekBar week={week} landing landed={at >= 5} />
        <p className="mt-4 text-center font-medium">{words}</p>
      </div>
    </section>
  );
}

/** Yesterday's number, cold, until the landing knocks it over. Only digits that change move. */
function Count({ from, to, on }: { from: number; to: number; on: boolean }) {
  const now = [...String(to)];
  const was = [...String(from).padStart(now.length, ' ')];
  return (
    <span aria-hidden="true" className="flex justify-center" data-on={on || undefined}>
      {now.map((d, i) => {
        const same = was[i] === d;
        return (
          <span key={i} className="digit" style={{ ['--i' as string]: now.length - 1 - i }}>
            <span className="digit-old" data-same={same || undefined}>
              {was[i]}
            </span>
            <span className="digit-new" data-same={same || undefined}>
              {d}
            </span>
          </span>
        );
      })}
    </span>
  );
}
