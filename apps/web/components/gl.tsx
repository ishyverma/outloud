'use client';
import { type ReactNode, type RefObject, useEffect, useRef } from 'react';
import type { Act, Stage } from '@/lib/gl/stage';

type Make = (stage: Stage) => Act;

/**
 * A place for a WebGL scene, with the plain version inside it. The plain one is
 * what the server sends, and what stays if this device has no WebGL, is short of
 * memory, or belongs to someone who asked for less motion or less data.
 */
export function Gl({
  load,
  children,
  className = '',
  beat,
  near = '300px',
}: {
  /** Fetches the scene's code, and builds it. Called once, when it is almost on the screen. */
  load: (host: HTMLElement) => Promise<Make>;
  /** The plain version. */
  children: ReactNode;
  className?: string;
  /** Change it to make a scene that has come to rest look at its props again. */
  beat?: unknown;
  near?: string;
}) {
  const box = useRef<HTMLSpanElement>(null);
  const make = useRef(load);
  useEffect(() => {
    const host = box.current;
    if (!host) return;
    // The page's first script decides this before anything is drawn.
    if (!('gl' in document.documentElement.dataset)) return;
    let end: (() => void) | undefined;
    let left = false;
    const plain = () => {
      host.dataset.gl = 'off';
      end?.();
      end = undefined;
    };
    const watch = new IntersectionObserver(
      async ([e]) => {
        if (!e?.isIntersecting) return;
        watch.disconnect();
        try {
          const [{ play }, build] = await Promise.all([
            import('@/lib/gl/stage'),
            make.current(host),
          ]);
          if (left) return;
          end = play(host, build, {
            ready: () => {
              host.dataset.gl = 'on';
            },
            lost: plain,
          });
        } catch {
          if (!left) plain();
        }
      },
      { rootMargin: near },
    );
    watch.observe(host);
    return () => {
      left = true;
      watch.disconnect();
      end?.();
      delete host.dataset.gl;
    };
  }, [near]);
  useEffect(() => {
    box.current?.dispatchEvent(new Event('gl:wake'));
  }, [beat]);
  return (
    <span ref={box} className={`gl ${className}`}>
      <span className="gl-plain">{children}</span>
    </span>
  );
}

/** Hands a scene the newest props without building it again. */
export function useLatest<T>(value: T): RefObject<T> {
  const ref = useRef(value);
  ref.current = value;
  return ref;
}
