import Link from 'next/link';
import type { ReactNode } from 'react';
import { GAMES, KINDS, type Kind } from '@/lib/arcade/rounds';
import { Box, Tilt, Toy } from './solid';

const standing = { transformStyle: 'preserve-3d' as const };
const angled = (y = -30) => ({ ...standing, transform: `rotateX(-18deg) rotateY(${y}deg)` });

/** A small solid scene for each game. */
const ART: Record<Kind, ReactNode> = {
  match: (
    <span className="flex items-center gap-1" style={standing}>
      <span style={{ ...standing, transform: 'rotateY(28deg)' }}>
        <Toy name="stack" className="w-16 sm:w-20" />
      </span>
      <span style={{ ...standing, transform: 'translateY(14px) rotateY(-28deg)' }}>
        <Toy name="bubble" className="w-16 sm:w-20" />
      </span>
    </span>
  ),
  bug: (
    <span className="block" style={{ ...standing, transform: 'rotateX(18deg) rotateY(-26deg)' }}>
      <Toy name="bug" className="w-28" thick={2.4} />
    </span>
  ),
  order: (
    <span className="grid gap-2.5" style={angled(-32)}>
      {['#ffc233', '#ffffff', '#b3ccff'].map((c, i) => (
        <span key={c} className="block" style={{ ...standing, marginLeft: i * 16 }}>
          <Box w="104px" h="24px" d="30px" color={c} />
        </span>
      ))}
    </span>
  ),
  find: (
    <span className="flex" style={{ ...standing, transform: 'rotateX(-6deg)' }}>
      {[-36, -12, 34].map((y, i) => (
        <span
          key={y}
          className="block"
          style={{ ...standing, transform: `rotateY(${y}deg)`, marginLeft: i ? -8 : 0 }}
        >
          <Box w="50px" h="70px" d="7px" color={i === 1 ? '#ffc233' : '#5d8cff'}>
            <span className="font-display text-2xl font-extrabold text-ink">
              {i === 1 ? '42' : ''}
            </span>
          </Box>
        </span>
      ))}
    </span>
  ),
  stack: (
    <span className="grid" style={angled()}>
      {(
        [
          ['(', '#5d8cff'],
          ['{', '#ff8fb0'],
          ['[', '#ffc233'],
        ] as const
      ).map(([c, color], i) => (
        <span key={c} className="block" style={{ ...standing, transform: `rotateY(${i * 9}deg)` }}>
          <Box w="58px" h="36px" d="58px" color={color}>
            <span className="font-mono text-xl font-bold text-ink">{c}</span>
          </Box>
        </span>
      ))}
    </span>
  ),
  walk: (
    <span className="block" style={{ ...standing, transform: 'rotateX(12deg) rotateY(30deg)' }}>
      <Toy name="tree" className="w-28" thick={2.4} />
    </span>
  ),
  race: (
    <span className="flex items-end gap-2.5" style={angled(-28)}>
      {[18, 34, 58, 96].map((h, i) => (
        <span key={h} className="block" style={standing}>
          <Box w="24px" h={`${h}px`} d="24px" color={i === 3 ? '#ffc233' : '#b3ccff'} />
        </span>
      ))}
    </span>
  ),
};
const COAT: Record<Kind, string> = {
  match: 'bg-sky text-ink',
  bug: 'bg-ink text-white',
  order: 'poster text-white',
  find: 'bg-sky text-ink',
  stack: 'bg-ink text-white',
  walk: 'poster text-white',
  race: 'bg-ink text-white',
};

/** Every little game, on a card that leans towards you. */
export function GameCards({ kinds }: { kinds?: readonly Kind[] }) {
  const cards = [
    ...(kinds ?? KINDS).map((k) => ({
      href: `/games/${k}`,
      coat: COAT[k],
      art: ART[k],
      ...GAMES[k],
    })),
    // The sprint has its own ranking, but it is a little game too.
    ...(kinds
      ? []
      : [
          {
            href: '/sprint',
            coat: 'poster text-white',
            name: 'Pattern sprint',
            about: 'Sixty seconds. Name every pattern you can.',
            art: (
              <span
                className="block"
                style={{ ...standing, transform: 'rotateX(8deg) rotateY(-30deg)' }}
              >
                <Toy name="bolt" className="w-28" thick={2.4} />
              </span>
            ),
          },
        ]),
  ];
  return (
    <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
      {cards.map((c) => (
        <li key={c.href}>
          <Tilt className="h-full">
            <Link
              href={c.href}
              className={`tilt-card flex min-h-64 flex-col rounded-[1.75rem] p-5 sm:min-h-72 sm:p-6 ${c.coat}`}
            >
              <span className="scene grid flex-1 place-items-center max-sm:scale-90">
                <span className="tilt-art" aria-hidden="true">
                  {c.art}
                </span>
              </span>
              <span className="mt-4 font-display text-[1.45rem] leading-none font-extrabold tracking-[-0.03em] sm:text-[1.7rem]">
                {c.name}
              </span>
              <span className="mt-1.5 text-[14px] leading-snug text-balance opacity-80">
                {c.about}
              </span>
              <span className="tilt-glare" aria-hidden="true" />
            </Link>
          </Tilt>
        </li>
      ))}
    </ul>
  );
}
