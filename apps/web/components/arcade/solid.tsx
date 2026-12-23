'use client';
import { type CSSProperties, type ReactNode, useEffect, useRef } from 'react';
import { Piece, type PieceName } from '../pieces';

/** A box with real sides. Sizes are CSS lengths. */
export function Box({
  w,
  h,
  d,
  color,
  children,
  className = '',
  style,
}: {
  w: string;
  h: string;
  d: string;
  color: string;
  /** Printed on the front. */
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <span
      className={`box ${className}`}
      style={{
        ['--w' as string]: w,
        ['--h' as string]: h,
        ['--d' as string]: d,
        ['--c' as string]: color,
        ...style,
      }}
    >
      <i className="k" />
      <i className="b" />
      <i className="l" />
      <i className="r" />
      <i className="t" />
      <i className="f">{children}</i>
    </span>
  );
}

/** Thick toys need more layers, or you see between them from the side. */
const layers = (thick: number) => (thick > 2 ? 17 : 9);

/** One of the pieces, with a thickness, so it can turn. */
export function Toy({
  name,
  className = 'w-20',
  thick = 1.6,
}: {
  name: PieceName;
  className?: string;
  /** Depth, in eighths of the whole, in pixels. */
  thick?: number;
}) {
  const count = layers(thick);
  return (
    <span className={`toy ${className}`} style={{ ['--deep' as string]: `${thick}px` }}>
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          className={i === 0 || i === count - 1 ? '' : 'mid'}
          style={{ ['--z' as string]: (i / (count - 1) - 0.5) * 8 }}
        >
          <Piece name={name} className="w-full" />
        </span>
      ))}
    </span>
  );
}

/** Lets you spin what's inside with a finger, and it keeps turning for a while. */
export function Spinner({
  children,
  label,
  className = '',
}: {
  children: ReactNode;
  label: string;
  className?: string;
}) {
  const box = useRef<HTMLButtonElement>(null);
  const it = useRef({ angle: -18, speed: 0, held: false, x: 0, frame: 0 });
  useEffect(() => () => cancelAnimationFrame(it.current.frame), []);
  const run = () => {
    const s = it.current;
    cancelAnimationFrame(s.frame);
    const step = () => {
      if (!s.held) {
        s.angle += s.speed;
        s.speed *= 0.965;
        // It comes to rest facing you.
        if (Math.abs(s.speed) < 1.2) {
          const rest = Math.round((s.angle + 18) / 360) * 360 - 18;
          s.angle += (rest - s.angle) * 0.08;
          if (Math.abs(rest - s.angle) < 0.2) {
            s.angle = rest;
            draw();
            return;
          }
        }
      }
      draw();
      s.frame = requestAnimationFrame(step);
    };
    s.frame = requestAnimationFrame(step);
  };
  const draw = () => {
    const el = box.current?.firstElementChild as HTMLElement | null;
    if (el) el.style.transform = `rotateY(${it.current.angle}deg)`;
  };
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  return (
    <button
      ref={box}
      type="button"
      aria-label={label}
      className={`scene block cursor-grab touch-pan-y select-none active:cursor-grabbing ${className}`}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        Object.assign(it.current, { held: true, x: e.clientX, speed: 0 });
        run();
      }}
      onPointerMove={(e) => {
        const s = it.current;
        if (!s.held) return;
        s.speed = (e.clientX - s.x) * 1.1;
        s.angle += s.speed;
        s.x = e.clientX;
      }}
      onPointerUp={() => {
        const s = it.current;
        s.held = false;
        // A tap gives it a push, too.
        if (Math.abs(s.speed) < 1 && !calm()) s.speed = 15;
      }}
      onPointerCancel={() => {
        it.current.held = false;
      }}
      onKeyDown={(e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        if (calm()) return;
        it.current.speed = 15;
        run();
      }}
    >
      <span
        className="block"
        style={{ transformStyle: 'preserve-3d', transform: 'rotateY(-18deg)' }}
      >
        {children}
      </span>
    </button>
  );
}

/** Leans towards the pointer. Fingers and people who want less motion get it flat. */
export function Tilt({ children, className = '' }: { children: ReactNode; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el || !matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches)
      return;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      el.dataset.on = '';
      el.style.setProperty('--tx', String(((e.clientX - r.x) / r.width) * 2 - 1));
      el.style.setProperty('--ty', String(((e.clientY - r.y) / r.height) * 2 - 1));
    };
    const leave = () => {
      delete el.dataset.on;
      el.style.setProperty('--tx', '0');
      el.style.setProperty('--ty', '0');
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
    };
  }, []);
  return (
    <div ref={box} className={`tilt ${className}`}>
      {children}
    </div>
  );
}
