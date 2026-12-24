import type { ReactNode } from 'react';
import { FLAME_AT_REST } from '@/lib/flame';

const edge = {
  stroke: '#1c3390',
  strokeWidth: 2.2,
  strokeLinejoin: 'round' as const,
  strokeLinecap: 'round' as const,
};

/**
 * The things Pip teaches with, as small toys. Same line and light as Pip.
 * Gold is only for what you earn: a coin, a star, a flame.
 */
const PIECES = {
  coin: (
    <>
      <circle cx="33" cy="35" r="25" fill="#e08a00" {...edge} />
      <circle cx="31" cy="31" r="25" fill="#ffc233" {...edge} />
      <circle cx="31" cy="31" r="17" fill="#ffd976" />
      <path d="M25 24L38 31L25 38Z" fill="#e08a00" {...edge} strokeWidth="1.600" />
    </>
  ),
  star: (
    <path
      d="M32 5L40 22.500L59 25L45 38L48.500 57L32 47.500L15.500 57L19 38L5 25L24 22.500Z"
      fill="#ffc233"
      {...edge}
    />
  ),
  flame: (
    // The same flame as everywhere else, standing on this 64 by 64 sheet.
    <g transform="translate(32 61) scale(.29)" strokeLinejoin="round">
      <path d={FLAME_AT_REST.outer} fill="#ffc91f" stroke="#1c3390" strokeWidth="8" />
      <path d={FLAME_AT_REST.middle} fill="#ff6a1f" />
      <path d={FLAME_AT_REST.heart} fill="#fff6dc" />
    </g>
  ),
  stack: (
    <>
      <path d="M6 45L32 34L58 45L32 57Z" fill="#1f49dc" {...edge} />
      <path d="M6 33L32 22L58 33L32 45Z" fill="#7ba4ff" {...edge} />
      <path d="M6 20L32 8L58 20L32 32Z" fill="#e3ecff" {...edge} />
    </>
  ),
  tree: (
    <>
      <path d="M32 16L15 46M32 16L49 46" fill="none" {...edge} strokeWidth="4" />
      <circle cx="32" cy="15" r="11" fill="#2f62ff" {...edge} />
      <circle cx="14" cy="47" r="11" fill="#b3ccff" {...edge} />
      <circle cx="50" cy="47" r="11" fill="#b3ccff" {...edge} />
    </>
  ),
  hash: (
    <>
      <rect x="6" y="6" width="52" height="52" rx="15" fill="#2f62ff" {...edge} />
      <path
        d="M27 18L23 46M41 18L37 46M17.500 26H47M16.500 38H46"
        fill="none"
        stroke="#fff"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </>
  ),
  braces: (
    <>
      <rect x="5" y="9" width="54" height="46" rx="14" fill="#060b3a" />
      <path
        d="M25 20C18 20 23 31 16 32C23 33 18 44 25 44M39 20C46 20 41 31 48 32C41 33 46 44 39 44"
        fill="none"
        stroke="#9dbcff"
        strokeWidth="4.500"
        strokeLinecap="round"
      />
    </>
  ),
  bubble: (
    <>
      <path
        d="M18 8H46C54 8 59 13 59 21V31C59 39 54 44 46 44H31L18 57V44C10 44 5 39 5 31V21C5 13 10 8 18 8Z"
        fill="#fff"
        {...edge}
      />
      <path
        d="M21 23V30M32 17V35M43 22V31"
        stroke="#2f62ff"
        strokeWidth="5.500"
        strokeLinecap="round"
      />
    </>
  ),
  window: (
    <>
      <rect x="3" y="20" width="58" height="24" rx="7" fill="#e3ecff" {...edge} />
      <path d="M17.500 20V44M46.500 20V44" {...edge} />
      <rect x="15" y="14" width="34" height="36" rx="8" fill="#2f62ff" {...edge} />
      <path d="M32 15V49" {...edge} stroke="#9dbcff" />
    </>
  ),
  shield: (
    <>
      <path d="M32 4L56 12V31C56 46 46 55 32 61C18 55 8 46 8 31V12Z" fill="#7ba4ff" {...edge} />
      <path d="M32 11L49 17V31C49 42 42 49 32 54Z" fill="#c9dbff" />
      <path
        d="M22 32L29.500 39.500L43 25"
        fill="none"
        stroke="#fff"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  bolt: <path d="M37 4L11 36H28L24 60L53 26H35Z" fill="#e3ecff" {...edge} />,
  mic: (
    <>
      <path d="M27 32L28 57Q32 62 36 57L37 32Z" fill="#16206b" {...edge} />
      <circle cx="32" cy="20" r="16" fill="#dce7ff" {...edge} />
      <path
        d="M17 15Q32 20 47 15M17 24Q32 29 47 24M26 5Q30 20 26 35M38 5Q34 20 38 35"
        fill="none"
        stroke="#1c3390"
        strokeOpacity=".4"
        strokeWidth="1.600"
      />
      <rect x="23" y="33" width="18" height="6" rx="3" fill="#4d7dff" {...edge} />
    </>
  ),
  bug: (
    <>
      <path
        d="M14 24L6 18M12 36H3M15 47L8 55M50 24L58 18M52 36H61M49 47L56 55"
        fill="none"
        {...edge}
        strokeWidth="3.500"
      />
      <circle cx="32" cy="16" r="10" fill="#0b1140" {...edge} />
      <ellipse cx="32" cy="37" rx="20" ry="22" fill="#ff6b8b" {...edge} />
      <path d="M32 16V59" {...edge} />
      <g fill="#0b1140">
        <circle cx="22" cy="30" r="4" />
        <circle cx="42" cy="30" r="4" />
        <circle cx="21" cy="45" r="4" />
        <circle cx="43" cy="45" r="4" />
      </g>
      <g fill="#fff">
        <circle cx="28.500" cy="13" r="2" />
        <circle cx="35.500" cy="13" r="2" />
      </g>
    </>
  ),
  speaker: (
    <>
      <circle cx="32" cy="32" r="28" fill="#2f62ff" {...edge} />
      <circle cx="32" cy="32" r="18" fill="#0b1140" />
      <circle cx="32" cy="32" r="8" fill="#9dbcff" />
    </>
  ),
} satisfies Record<string, ReactNode>;
export type PieceName = keyof typeof PIECES;

export function Piece({ name, className = 'size-12' }: { name: PieceName; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={`block overflow-visible ${className}`}>
      {PIECES[name]}
    </svg>
  );
}

/** Where one piece lands: percent of the box, size in rem, tilt in degrees. */
export type Landing = [name: PieceName, x: number, y: number, size: number, tilt: number];

/** Pieces fall in, tumble and come to rest. Put it inside a `Seen` to wait for the reader. */
export function Shower({ pieces, className = '' }: { pieces: Landing[]; className?: string }) {
  return (
    <span aria-hidden="true" className={`pointer-events-none absolute inset-0 ${className}`}>
      {pieces.map(([name, x, y, size, tilt], i) => (
        <span
          key={i}
          className="drop"
          style={{
            left: `${x}%`,
            top: `${y}%`,
            width: `${size}rem`,
            ['--tilt' as string]: `${tilt}deg`,
            ['--late' as string]: `${(i * 137) % 620}ms`,
          }}
        >
          <Piece name={name} className="w-full" />
        </span>
      ))}
    </span>
  );
}
