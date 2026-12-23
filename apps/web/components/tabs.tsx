'use client';
import { useCallback, useEffect, useRef } from 'react';

/** A few choices with one pill that slides to the chosen one. */
export function Tabs<T extends string>(props: {
  label: string;
  options: readonly (readonly [T, string])[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  const bar = useRef<HTMLFieldSetElement>(null);
  const pill = useRef<HTMLSpanElement>(null);
  const place = useCallback((slide: boolean) => {
    const on = bar.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
    const p = pill.current;
    if (!on || !p) return;
    if (!slide) p.style.transition = 'none';
    p.style.transform = `translateX(${on.offsetLeft}px)`;
    p.style.width = `${on.offsetWidth}px`;
    if (!slide) {
      void p.offsetWidth;
      p.style.transition = '';
    }
  }, []);
  const drawn = useRef(false);
  useEffect(() => {
    place(drawn.current);
    drawn.current = true;
  }, [place, props.value]);
  useEffect(() => {
    // Covers window resizes, late fonts and tabs that start out hidden.
    const watch = new ResizeObserver(() => place(false));
    if (bar.current) watch.observe(bar.current);
    return () => watch.disconnect();
  }, [place]);
  return (
    <fieldset ref={bar} className={`t-tabs w-fit ${props.className ?? ''}`}>
      <legend className="sr-only">{props.label}</legend>
      <span ref={pill} className="t-tabs-pill" aria-hidden="true" />
      {props.options.map(([value, name]) => (
        <button
          key={value}
          type="button"
          aria-pressed={value === props.value}
          onClick={() => props.onChange(value)}
          className="t-tab min-h-9 px-4 font-medium"
        >
          {name}
        </button>
      ))}
    </fieldset>
  );
}

/** A dropdown. */
export function Pick<T extends string>(props: {
  label: string;
  options: readonly (readonly [T, string])[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <select
      aria-label={props.label}
      value={props.value}
      onChange={(e) => props.onChange(e.target.value as T)}
      className={`pick ${props.className ?? ''}`}
    >
      {props.options.map(([value, name]) => (
        <option key={value} value={value}>
          {name}
        </option>
      ))}
    </select>
  );
}
