'use client';
import { useEffect, useState } from 'react';
import type { Drawing as Picture } from '@/lib/drawing';

const CELL = 44;
const GAP = 6;

/** A picture Pip draws, one step at a time. */
export function Drawing({ picture }: { picture: Picture }) {
  const { steps, title } = picture;
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(true);
  useEffect(() => {
    if (!playing) return;
    if (at >= steps.length - 1) return setPlaying(false);
    const t = setTimeout(() => setAt(at + 1), 2200);
    return () => clearTimeout(t);
  }, [playing, at, steps.length]);
  const s = steps[at];
  if (!s) return null;
  const widest = Math.max(...steps.map((x) => x.cells.length));
  const marks = [...new Set(steps.flatMap((x) => Object.keys(x.marks)))];
  const go = (to: number) => {
    setPlaying(false);
    setAt(Math.max(0, Math.min(steps.length - 1, to)));
  };
  return (
    <figure className="arrive rounded-2xl border border-line bg-panel p-4">
      {title && <figcaption className="font-medium">{title}</figcaption>}
      {widest > 0 && (
        <div className="mt-2 overflow-x-auto pt-1 pb-1">
          <div className="relative" style={{ width: widest * (CELL + GAP), height: CELL + 26 }}>
            {s.cells.map((c, i) => (
              <span
                key={i}
                data-on={s.on.includes(i) || undefined}
                className="cell absolute top-0 grid place-items-center rounded-xl border border-line bg-bg font-mono text-[13px]"
                style={{ width: CELL, height: CELL, left: i * (CELL + GAP) }}
              >
                {c}
              </span>
            ))}
            {marks.map((name) => {
              const i = s.marks[name];
              const together = marks.filter((m) => s.marks[m] === i);
              const shown = i !== undefined && i >= 0 && i < s.cells.length;
              return (
                <span
                  key={name}
                  className="mark absolute left-0 text-center font-mono text-[12px] font-semibold"
                  style={{
                    top: CELL + 5,
                    width: CELL,
                    opacity: shown ? 1 : 0,
                    transform: `translateX(${(shown ? i : 0) * (CELL + GAP) + (together.indexOf(name) - (together.length - 1) / 2) * 15}px)`,
                  }}
                >
                  {name}
                </span>
              );
            })}
          </div>
        </div>
      )}
      {(Object.keys(s.map).length > 0 || s.stack.length > 0) && (
        <div className="mt-2 flex flex-wrap items-end gap-1.5 font-mono text-[12px]">
          {Object.entries(s.map).map(([k, v]) => (
            <span key={k} className="arrive rounded-lg border border-line bg-bg px-2 py-1">
              {k} <span className="text-soft">→ {v}</span>
            </span>
          ))}
          {s.stack.length > 0 && (
            <span className="flex flex-col-reverse gap-1">
              {s.stack.map((v, i) => (
                <span
                  key={i}
                  className="arrive min-w-14 rounded-lg border border-line bg-bg px-2 py-1 text-center"
                >
                  {v}
                </span>
              ))}
            </span>
          )}
        </div>
      )}
      <p className="mt-3 min-h-6">{s.note}</p>
      {steps.length > 1 && (
        <div className="mt-2 flex items-center gap-1.5">
          {steps.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Step ${i + 1} of ${steps.length}`}
              aria-current={i === at ? 'step' : undefined}
              onClick={() => go(i)}
              className="step"
            />
          ))}
          <button
            type="button"
            className="link ml-auto min-h-8 text-[13px]"
            onClick={() => {
              if (playing) return setPlaying(false);
              if (at === steps.length - 1) setAt(0);
              setPlaying(true);
            }}
          >
            {playing ? 'Pause' : at === steps.length - 1 ? 'Play again' : 'Play'}
          </button>
        </div>
      )}
    </figure>
  );
}
