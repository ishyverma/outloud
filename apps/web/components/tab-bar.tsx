'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Piece, type PieceName } from './pieces';
import { Avatar } from './player';

const TABS: [href: string, label: string, icon: PieceName, under: string[]][] = [
  ['/learn', 'Learn', 'tree', ['/learn']],
  ['/games', 'Games', 'coin', ['/games', '/sprint']],
  ['/play', 'Duels', 'bolt', ['/play', '/daily']],
  ['/leaderboard', 'Leaderboard', 'star', ['/leaderboard']],
];
/** In the middle of something, the whole screen belongs to it. */
export const busy = (path: string) =>
  /^\/(games\/|problems\/|interview\/|duel\/|play\/|start|beat\/)/.test(path);

/** The way around on a phone, where a thumb can reach it. */
export function TabBar({ me }: { me?: { name: string; image?: string | null } }) {
  const path = usePathname();
  if (busy(path)) return null;
  const you = path.startsWith('/you');
  return (
    <>
      <div className="h-20 sm:hidden" />
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t-2 border-line bg-bg px-2 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] sm:hidden"
      >
        {TABS.map(([href, label, icon, under]) => {
          const on = under.some((u) => path.startsWith(u));
          return (
            <Link
              key={href}
              href={href}
              aria-label={label}
              aria-current={on ? 'page' : undefined}
              className="tab-spot"
            >
              <Piece key={String(on)} name={icon} className="size-8" />
            </Link>
          );
        })}
        <Link
          href="/you"
          aria-label="You"
          aria-current={you ? 'page' : undefined}
          className="tab-spot"
        >
          <Avatar name={me?.name ?? 'You'} image={me?.image} className="size-8 text-[12px]" />
        </Link>
      </nav>
    </>
  );
}
