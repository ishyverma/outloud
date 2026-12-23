'use client';
import { type ReactNode, useEffect, useRef } from 'react';

/** Holds the animations inside it until the reader gets there. */
export function Seen({ children, className }: { children: ReactNode; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const watch = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting) return;
        el.dataset.seen = 'true';
        watch.disconnect();
      },
      { threshold: 0.25 },
    );
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return (
    <div ref={box} data-seen="false" className={className}>
      {children}
    </div>
  );
}
