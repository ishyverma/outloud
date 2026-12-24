'use client';
import { useEffect, useId, useRef } from 'react';
import { CALM, FLAME_AT_REST, flame } from '@/lib/flame';

const COLD = { outer: '#c9ccd8', top: '#a9adbd', low: '#a9adbd', heart: '#8b90a3' };
const HOT = { outer: '#ffd21f', top: '#ff3f4e', low: '#ff9a0a', heart: '#fffaf0' };

/** The three layers. Everything else that moves them does it through the refs. */
export function FlameLayers({
  id,
  lit = true,
  paths = FLAME_AT_REST,
}: {
  id: string;
  lit?: boolean;
  paths?: ReturnType<typeof flame>;
}) {
  const c = lit ? HOT : COLD;
  return (
    <g strokeLinejoin="round">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop data-f="top" stopColor={c.top} />
          <stop data-f="low" offset="1" stopColor={c.low} />
        </linearGradient>
      </defs>
      <path data-f="outer" d={paths.outer} fill={c.outer} stroke={c.outer} strokeWidth="15" />
      <path
        data-f="middle"
        d={paths.middle}
        fill={`url(#${id})`}
        stroke={`url(#${id})`}
        strokeWidth="9"
      />
      <path data-f="heart" d={paths.heart} fill={c.heart} stroke={c.heart} strokeWidth="7" />
    </g>
  );
}

/** A flame that keeps burning quietly wherever it is put. Cold ones don't move. */
export function Flame({
  lit = true,
  still = false,
  className = 'size-24',
}: {
  lit?: boolean;
  still?: boolean;
  className?: string;
}) {
  const id = `fl${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const box = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const svg = box.current;
    if (!svg || !lit || still || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const part = (n: string) => svg.querySelector(`[data-f="${n}"]`);
    const layers = ['outer', 'middle', 'heart'].map(part);
    let frame = 0;
    let shown = false;
    const draw = (ms: number) => {
      const p = flame({ ...CALM, wild: 0.42, time: ms / 1000 });
      layers[0]?.setAttribute('d', p.outer);
      layers[1]?.setAttribute('d', p.middle);
      layers[2]?.setAttribute('d', p.heart);
      frame = shown ? requestAnimationFrame(draw) : 0;
    };
    const watch = new IntersectionObserver(([e]) => {
      shown = Boolean(e?.isIntersecting);
      if (shown && !frame) frame = requestAnimationFrame(draw);
    });
    watch.observe(svg);
    return () => {
      watch.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [lit, still]);
  return (
    <svg
      ref={box}
      viewBox="-115 -205 230 220"
      aria-hidden="true"
      className={`block overflow-visible ${className}`}
    >
      <FlameLayers id={id} lit={lit} />
    </svg>
  );
}
