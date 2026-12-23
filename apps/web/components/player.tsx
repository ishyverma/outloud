import { Pip } from './pip';

const TINTS = ['#2f62ff', '#0f9d76', '#e2683c', '#8a5cf5', '#d1437a', '#1f8fb8', '#b7791f'];

/** A person's picture, their initials, or Pip for the bot. */
export function Avatar({
  name,
  image,
  bot,
  className = 'size-10',
}: {
  name: string;
  image?: string | null;
  bot?: boolean;
  className?: string;
}) {
  if (bot)
    return (
      <span className={`relative block shrink-0 overflow-hidden rounded-full bg-sky ${className}`}>
        <Pip still mood="happy" className="absolute! -inset-[18%] size-[136%]!" />
      </span>
    );
  if (image)
    return (
      <img
        src={image}
        alt=""
        referrerPolicy="no-referrer"
        className={`shrink-0 rounded-full ${className}`}
      />
    );
  const tint = TINTS[[...name].reduce((s, c) => s + c.charCodeAt(0), 0) % TINTS.length];
  const letters = name
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-full font-semibold text-white ${className}`}
      style={{ background: tint }}
    >
      <span className="[text-box:trim-both_cap_alphabetic]">{letters}</span>
    </span>
  );
}
