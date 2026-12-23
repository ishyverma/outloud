'use client';
import type { Thrown } from '@/lib/gl/pit-scene';
import { Gl } from './gl';
import { type Landing, Shower } from './pieces';

/**
 * The falling pieces as solid toys you can push, grab and throw.
 * With `pile` they land on whatever carries `data-floor` in the same section and
 * roll off anything marked `data-solid`. Otherwise they float where they belong.
 */
export function ToyPit({
  pieces,
  pile,
  className = '',
}: {
  pieces: Landing[];
  pile?: boolean;
  className?: string;
}) {
  return (
    <Gl
      className={`absolute inset-0 ${className}`}
      load={async (host) => {
        const { pit } = await import('@/lib/gl/pit-scene');
        const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
        const drawn = [...host.querySelectorAll<SVGSVGElement>('.drop > svg')];
        const { width, height } = host.getBoundingClientRect();
        const toys = pieces.flatMap(([, x, y, size, tilt], i): Thrown[] => {
          const svg = drawn[i];
          // Solid things look smaller than flat ones.
          const px = size * rem * 1.22;
          return svg
            ? [{ svg, size: px, tilt, x: x / 100 + px / 2 / width, y: y / 100 + px / 2 / height }]
            : [];
        });
        const measure = () => {
          const box = host.getBoundingClientRect();
          const near = host.parentElement;
          const window =
            near?.querySelector('[data-floor] .ss-window') ?? near?.querySelector('[data-floor]');
          const top = window?.getBoundingClientRect();
          return {
            floor: box.height,
            ledge: top && { x: top.x - box.x, y: top.y - box.y },
            solids: [...(near?.querySelectorAll('[data-solid]') ?? [])].map((s) => {
              const r = s.getBoundingClientRect();
              // Pip's body is narrower than the square it is drawn on.
              return {
                x: r.x + r.width / 2 - box.x,
                y: r.y + r.height * 0.53 - box.y,
                r: r.width * 0.33,
              };
            }),
          };
        };
        return pit(toys, pile ? measure : undefined);
      }}
    >
      <Shower pieces={pieces} />
    </Gl>
  );
}
