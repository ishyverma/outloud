'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Flame } from './icons';

const PIECES = Array.from({ length: 44 }, (_, i) => {
  const turn = (i * 137.5 * Math.PI) / 180;
  const far = 120 + ((i * 53) % 260);
  return {
    x: Math.cos(turn) * far,
    y: Math.sin(turn) * far * 0.7 - 130,
    spin: ((i * 97) % 720) - 360,
    late: (i * 7) % 90,
    round: i % 3 === 0,
    plain: i % 4 === 0,
  };
});

/** One burst, for the moment a problem is solved. */
export function Confetti() {
  return (
    <span aria-hidden="true" className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {PIECES.map((p, i) => (
        <span
          key={i}
          className={`confetti ${p.round ? 'rounded-full' : 'rounded-[2px]'} ${p.plain ? 'bg-text' : 'bg-pip'}`}
          style={{
            ['--x' as string]: `${p.x}px`,
            ['--y' as string]: `${p.y}px`,
            ['--spin' as string]: `${p.spin}deg`,
            animationDelay: `${p.late}ms`,
          }}
        />
      ))}
    </span>
  );
}

/** Rolls each digit up to its value. */
export function Roll({ value }: { value: number }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setShown(value));
    return () => cancelAnimationFrame(frame);
  }, [value]);
  const digits = String(shown).padStart(String(value).length, '0');
  return (
    <span className="roll">
      <span className="sr-only">{value}</span>
      {[...digits].map((d, i) => (
        <span key={i} aria-hidden="true" className="roll-digit">
          <span
            style={{ transform: `translateY(${-Number(d) * 10}%)`, transitionDelay: `${i * 70}ms` }}
          >
            {'0123456789'.split('').map((n) => (
              <span key={n}>{n}</span>
            ))}
          </span>
        </span>
      ))}
    </span>
  );
}

interface Earned {
  points: number;
  streak: number;
  next: { slug: string; title: string };
}

export function Win({
  slug,
  gained,
  onExplain,
}: {
  slug: string;
  /** Points this solve added. Zero when it was solved before. */
  gained: (now: number) => number;
  onExplain: () => void;
}) {
  const [earned, setEarned] = useState<Earned>();
  useEffect(() => {
    void fetch(`/api/next?after=${slug}`)
      .then((r) => (r.ok ? r.json() : undefined))
      .then(setEarned)
      .catch(() => {});
  }, [slug]);
  const plus = earned ? gained(earned.points) : 0;
  return (
    <div className="mt-4 grid gap-4">
      <Confetti />
      <div className="flex min-h-9 flex-wrap items-center gap-x-6 gap-y-2">
        {earned && (
          <>
            {plus > 0 && (
              <span className="font-display text-2xl">
                +<Roll value={plus} /> points
              </span>
            )}
            <span className="flex items-center gap-1.5">
              <Flame className="size-5 text-pip" />
              {earned.streak} {earned.streak === 1 ? 'day' : 'days'} in a row
            </span>
          </>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-pip" onClick={onExplain}>
          Explain it to Pip
        </button>
        {earned && (
          <Link href={`/problems/${earned.next.slug}`} className="btn btn-quiet">
            Next: {earned.next.title}
          </Link>
        )}
      </div>
    </div>
  );
}
