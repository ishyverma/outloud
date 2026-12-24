'use client';
import { type ReactNode, useEffect, useState } from 'react';
import { sounds } from '@/lib/sounds';

export interface Fact {
  /** A word that says how good it was, and not only what it is. */
  label: string;
  icon: ReactNode;
  value: number;
  show: (n: number) => string;
  color: string;
}

/** Three results, one after the other. Each lands, and then counts up. */
export function Facts({ facts }: { facts: Fact[] }) {
  return (
    <ul className="mx-auto mt-8 grid w-full max-w-lg grid-cols-3 gap-3">
      {facts.map((f, i) => (
        <One key={i} fact={f} at={i} />
      ))}
    </ul>
  );
}

function One({ fact: f, at }: { fact: Fact; at: number }) {
  const [on, setOn] = useState(false);
  const [n, setN] = useState(0);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setOn(true);
      setN(f.value);
      return;
    }
    let frame = 0;
    const start = setTimeout(
      () => {
        setOn(true);
        sounds.flip();
        const from = performance.now() + 180;
        const step = (t: number) => {
          const k = Math.min(1, Math.max(0, (t - from) / 480));
          setN(Math.round(f.value * (1 - (1 - k) ** 3)));
          if (k < 1) frame = requestAnimationFrame(step);
          else sounds.notch(at * 2 + 1);
        };
        frame = requestAnimationFrame(step);
      },
      1500 + at * 420,
    );
    return () => {
      clearTimeout(start);
      cancelAnimationFrame(frame);
    };
  }, [at, f.value]);
  return (
    <li
      data-on={on || undefined}
      className="fact overflow-hidden rounded-[1.1rem] p-[3px]"
      style={{ background: f.color }}
    >
      <p className="py-1.5 text-[13px] font-bold text-white">{f.label}</p>
      <p
        className="flex h-20 items-center justify-center gap-1.5 rounded-[0.95rem] bg-bg font-display text-[1.65rem] font-extrabold tracking-[-0.03em] tabular-nums"
        style={{ color: f.color }}
      >
        {f.icon}
        {f.show(n)}
      </p>
    </li>
  );
}
