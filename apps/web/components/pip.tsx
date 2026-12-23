'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { FACES, type Face, type Mood } from '@/lib/moods';
import { pose, STILL } from '@/lib/pip';
import { PipArt } from './pip-art';

const KEYS = Object.keys(FACES.calm) as (keyof Face)[];

/**
 * Pip, the tutor. Drawn on the server as a still picture and brought to life here.
 * Every part is a spring, so any mood can turn into any other halfway through.
 */
export function Pip({
  mood = 'calm',
  level,
  look,
  glasses = false,
  mic = false,
  still = false,
  solid,
  className = 'size-40',
}: {
  mood?: Mood;
  /** How loud Pip is talking, 0 to 1. Moves the mouth and the bars on its chest. */
  level?: () => number;
  /** Where to look, instead of at the pointer. -1 is left, 1 is right. */
  look?: number;
  /** Worn for interviews. */
  glasses?: boolean;
  mic?: boolean;
  /** Doesn't move. For small or repeated copies. */
  still?: boolean;
  /** Toys bump into it. */
  solid?: boolean;
  className?: string;
}) {
  const id = `pip${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const box = useRef<HTMLSpanElement>(null);
  // React draws the first mood once. After that the springs own the drawing.
  const [first] = useState(mood);
  const now = useRef({ mood, level, look });
  useEffect(() => {
    now.current = { mood, level, look };
  });

  useEffect(() => {
    const root = box.current;
    if (!root || still) return;
    const part = new Map(
      [...root.querySelectorAll<SVGElement>('[data-p]')].map((e) => [e.dataset.p as string, e]),
    );
    const drawn = new Map<string, string | number>();
    // Only what changed is written, so a resting Pip costs the page almost nothing.
    const put = (name: string, key: string, value: string | number) => {
      const slot = `${name}.${key}`;
      if (drawn.get(slot) === value) return;
      drawn.set(slot, value);
      part.get(name)?.setAttribute(key, String(value));
    };
    const draw = (f: Face, extra: typeof STILL) => {
      const p = pose(f, extra);
      put('shadow', 'rx', p.shadow);
      put('all', 'transform', p.all);
      put('face', 'transform', p.face);
      put('tuft', 'transform', p.tuft);
      put('mic', 'transform', p.mic);
      put('blush', 'opacity', p.blush);
      put('mouth', 'd', p.mouthOpen);
      put('inside', 'd', p.mouthOpen);
      put('lip', 'd', p.mouthTop);
      put('tongue', 'transform', p.tongue);
      p.bars.forEach((b, i) => {
        put(`bar-${i}`, 'transform', b);
      });
      for (const i of [0, 1] as const) {
        put(`ear-${i}`, 'transform', p.ears[i] as string);
        put(`arm-${i}`, 'transform', p.arms[i] as string);
        const e = p.eyes[i];
        if (!e) continue;
        put(`white-${i}`, 'opacity', e.white);
        put(`pupil-${i}`, 'transform', e.pupil);
        put(`lid-${i}`, 'transform', e.lid);
        put(`under-${i}`, 'transform', e.under);
        put(`shut-${i}`, 'opacity', e.shut);
        put(`arc-${i}`, 'opacity', e.arc);
        put(`brow-${i}`, 'transform', e.brow);
      }
    };

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      // The mood still changes. It just doesn't move.
      const t = setInterval(() => draw(FACES[now.current.mood], STILL), 200);
      return () => clearInterval(t);
    }

    const at: Face = { ...FACES[now.current.mood] };
    const speed = Object.fromEntries(KEYS.map((k) => [k, 0])) as unknown as Face;
    const pointer = { x: 0, y: 0 };
    const follow = (e: PointerEvent) => {
      const r = root.getBoundingClientRect();
      const x = (e.clientX - r.x - r.width / 2) / 380;
      const y = (e.clientY - r.y - r.height / 2) / 380;
      const far = Math.max(1, Math.hypot(x, y));
      pointer.x = x / far;
      pointer.y = -y / far;
    };
    addEventListener('pointermove', follow, { passive: true });
    let visible = true;
    const seen = new IntersectionObserver(([e]) => {
      visible = Boolean(e?.isIntersecting);
    });
    seen.observe(root);

    let frame = 0;
    let last = performance.now();
    const born = last;
    let shown = now.current.mood;
    let squash = 0;
    let squashSpeed = 0;
    let blinkAt = 1.4;
    let talk = 0;
    const bars: [number, number, number] = [0.4, 0.8, 0.5];
    const tick = (ms: number) => {
      frame = requestAnimationFrame(tick);
      const dt = Math.min(0.032, (ms - last) / 1000);
      last = ms;
      if (!visible) return;
      const t = (ms - born) / 1000;
      const { mood: want, level: loud, look: aim } = now.current;
      if (want !== shown) {
        // A little squash, so a change of mood lands like a small hop.
        squashSpeed -= want === 'proud' || want === 'surprised' ? 2.6 : 1.2;
        shown = want;
      }
      const target = FACES[want];
      const x = aim ?? pointer.x;
      const y = aim === undefined ? pointer.y : -0.1;
      const roams = want !== 'thinking' && want !== 'sleepy';
      for (const k of KEYS) {
        let goal = target[k];
        if (roams) {
          if (k === 'lookX') goal += x * 0.85;
          if (k === 'lookY') goal += y * 0.7;
          if (k === 'turn') goal += x * 0.32;
          if (k === 'nod') goal -= y * 0.16;
        }
        const eyes = k === 'lookX' || k === 'lookY';
        speed[k] += ((eyes ? 260 : 170) * (goal - at[k]) - (eyes ? 26 : 17) * speed[k]) * dt;
        at[k] += speed[k] * dt;
      }
      squashSpeed += (-280 * squash - 13 * squashSpeed) * dt;
      squash += squashSpeed * dt;
      talk += ((loud?.() ?? 0) - talk) * Math.min(1, dt * 26);
      const singing = shown === 'cheer' ? 0.35 + Math.abs(Math.sin(t * 7)) * 0.4 : 0;
      const voice = Math.max(talk, singing);
      for (const i of [0, 1, 2] as const) {
        const rest = [0.4, 0.8, 0.5][i] as number;
        const goal =
          voice > 0.04 ? 0.15 + voice * (0.55 + 0.45 * Math.sin(t * 17 + i * 2.1)) : rest;
        bars[i] += (goal - bars[i]) * Math.min(1, dt * 18);
      }
      if (t > blinkAt + 0.13) blinkAt = t + 2 + Math.random() * 3.5;
      draw(at, {
        blink: t > blinkAt ? 0.02 : 1,
        talk,
        hop: shown === 'proud' ? Math.abs(Math.sin(t * 6)) * 0.13 : 0,
        breathe: Math.sin(t * 1.8),
        squash,
        wave: shown === 'wave' || shown === 'cheer' ? Math.sin(t * 9) * 0.24 : 0,
        bars,
      });
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener('pointermove', follow);
      seen.disconnect();
    };
  }, [still]);

  return (
    <span
      ref={box}
      aria-hidden="true"
      data-solid={solid || undefined}
      className={`relative block shrink-0 ${className}`}
    >
      <PipArt
        id={id}
        mood={still ? mood : first}
        glasses={glasses}
        mic={mic}
        className="size-full overflow-visible"
      />
    </span>
  );
}
