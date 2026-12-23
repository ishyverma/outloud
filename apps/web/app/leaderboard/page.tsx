import type { Metadata } from 'next';
import Link from 'next/link';
import { time } from '@/components/hub';
import { LeagueBadge } from '@/components/league';
import { Avatar } from '@/components/player';
import { leagueOf } from '@/lib/game';
import { board } from '@/lib/server/boards';
import { currentLearner } from '@/lib/server/learner';

export const metadata: Metadata = { title: 'Leaderboard' };
export const dynamic = 'force-dynamic';

const BOARDS = {
  pattern: { name: 'Pattern duel', unit: 'rating' },
  code: { name: 'Code duel', unit: 'rating' },
  sprint: { name: 'Sprint today', unit: 'right' },
  daily: { name: 'Daily today', unit: 'time' },
} as const;
type Kind = keyof typeof BOARDS;

export default async function Leaderboard({
  searchParams,
}: {
  searchParams: Promise<{ board?: string }>;
}) {
  const asked = (await searchParams).board;
  const kind: Kind = asked && asked in BOARDS ? (asked as Kind) : 'pattern';
  const me = await currentLearner();
  const { list, mine } = await board(kind, me, 100);
  const rated = kind === 'pattern' || kind === 'code';
  const show = (v: number) => (kind === 'daily' ? time(v) : v);
  return (
    <main className="mx-auto max-w-3xl px-4 pt-8 pb-24 sm:px-6">
      <h1 className="text-[clamp(2.8rem,8vw,4.5rem)] leading-[0.9] font-extrabold tracking-[-0.035em]">
        Leaderboard
      </h1>
      <nav aria-label="Boards" className="t-tabs mt-6 max-w-full overflow-x-auto">
        {(Object.keys(BOARDS) as Kind[]).map((k) => (
          <Link
            key={k}
            href={`/leaderboard?board=${k}`}
            aria-current={k === kind ? 'page' : undefined}
            className={`relative min-h-9 shrink-0 rounded-[10px] px-4 py-1.5 font-medium whitespace-nowrap ${k === kind ? 'bg-bg text-text' : 'text-soft'}`}
          >
            {BOARDS[k].name}
          </Link>
        ))}
      </nav>
      {mine && !list.some((r) => r.id === me) && (
        <p className="mt-5 rounded-2xl bg-raised px-5 py-3">
          You are number {mine.rank}, at {show(mine.value)}.
        </p>
      )}
      <ol className="mt-5">
        {list.map((r) => (
          <li
            key={r.id}
            className={`grid grid-cols-[2.5rem_auto_1fr_auto] items-center gap-3 border-t border-line px-2 py-3 ${r.id === me ? 'rounded-xl bg-raised' : ''}`}
          >
            <span
              className={`font-display text-xl font-bold tabular-nums ${r.rank <= 3 ? 'text-pip-text' : 'text-soft'}`}
            >
              {r.rank}
            </span>
            <Avatar name={r.name} image={r.image} className="size-9 text-[12px]" />
            <span className="min-w-0">
              <span className="block truncate font-medium">
                {r.name}
                {r.id === me && <span className="text-soft"> (you)</span>}
              </span>
              {r.detail && <span className="block text-[13px] text-soft">{r.detail}</span>}
            </span>
            <span className="flex items-center gap-2 font-semibold tabular-nums">
              {rated && <LeagueBadge name={leagueOf(r.value).name} className="size-6" />}
              {show(r.value)}
            </span>
          </li>
        ))}
        {!list.length && (
          <li className="border-t border-line py-12 text-soft">
            Nobody here yet.{' '}
            <Link
              href={kind === 'daily' ? '/daily' : kind === 'sprint' ? '/sprint' : `/play/${kind}`}
              className="link underline"
            >
              Be the first
            </Link>
            .
          </li>
        )}
      </ol>
    </main>
  );
}
