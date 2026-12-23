'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Theme } from './icons';
import { Logo } from './logo';
import { Piece } from './pieces';
import { Avatar } from './player';

const PAGES = [
  ['/learn', 'Learn', ['/learn', '/problems', '/interview']],
  ['/play', 'Duels', ['/play', '/duel', '/sprint', '/daily']],
  ['/games', 'Games', ['/games']],
  ['/leaderboard', 'Leaderboard', ['/leaderboard']],
] as const;

function switchTheme() {
  const root = document.documentElement;
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  root.dataset.theme = next;
  localStorage.setItem('outloud:theme', next);
}

export function Header({
  me,
  streak,
}: {
  streak?: number;
  me?: { name: string; image?: string | null; signedIn: boolean };
}) {
  const path = usePathname();
  // A finished game can make the streak grow while this stays on the page.
  const [days, setDays] = useState(streak);
  useEffect(() => {
    const grew = (e: Event) => setDays((e as CustomEvent<number>).detail);
    addEventListener('outloud:streak', grew);
    return () => removeEventListener('outloud:streak', grew);
  }, []);
  if (/^\/(games\/|start)/.test(path)) return null;
  return (
    <header className="flex h-14 items-center gap-3.5 px-4 sm:gap-6 sm:px-6">
      <Link
        href="/"
        aria-label="Outloud home"
        className="flex items-center gap-2 font-display text-xl font-extrabold tracking-[-0.035em]"
      >
        <Logo />
        <span className="sm:max-md:hidden">Outloud</span>
      </Link>
      <nav className="hidden gap-5 sm:flex">
        {PAGES.map(([href, label, under]) => (
          <Link
            key={href}
            href={href}
            aria-current={under.some((u) => path.startsWith(u)) ? 'page' : undefined}
            className="link py-2"
          >
            {label}
          </Link>
        ))}
      </nav>
      <button
        type="button"
        onClick={switchTheme}
        aria-label="Switch between black and white"
        title="Switch between black and white"
        className="link ml-auto grid size-9 place-items-center"
      >
        <Theme />
      </button>
      {days !== undefined && (
        <Link
          href="/games"
          aria-label={`${days} ${days === 1 ? 'day' : 'days'} in a row`}
          className={`flex items-center gap-1.5 font-display text-lg font-extrabold tabular-nums ${days ? 'text-streak' : 'text-faint'}`}
        >
          <Piece name="flame" className={`size-7 ${days ? '' : 'opacity-40 grayscale'}`} />
          <span key={days} className="score-pop">
            {days}
          </span>
        </Link>
      )}
      <Link
        href="/you"
        aria-current={path.startsWith('/you') ? 'page' : undefined}
        className="flex items-center gap-2 rounded-full py-1 pr-1 sm:pl-3"
      >
        {me?.signedIn ? (
          <span className="max-lg:sr-only">{me.name}</span>
        ) : (
          <span className="font-medium max-sm:sr-only">{me ? 'Sign in' : 'Sign in'}</span>
        )}
        <Avatar name={me?.name ?? 'You'} image={me?.image} className="size-8 text-[12px]" />
      </Link>
    </header>
  );
}
