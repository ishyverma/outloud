import { and, dailyRuns, eq } from '@outloud/db';
import Link from 'next/link';
import type { ComponentProps } from 'react';
import { MODES, utcDay } from '@/lib/game';
import { board, ratingsOf, recentDuels, today } from '@/lib/server/boards';
import { db } from '@/lib/server/db';
import { dailyProblem } from '@/lib/server/picks';
import { Arrow } from './icons';
import { LeagueBadge } from './league';
import { Pip } from './pip';
import { Avatar } from './player';
import { StreakCard } from './streak-card';

export const time = (ms: number) => {
  const s = Math.round(ms / 1000);
  return s >= 3600
    ? `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`
    : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** Every game, with the numbers that make each one worth playing. */
export async function Hub({
  me,
  wins,
}: {
  me?: string;
  wins: { streak: number; shields: number; week: ComponentProps<typeof StreakCard>['week'] };
}) {
  const day = utcDay();
  const daily = dailyProblem(day);
  const [r, top, recent, stats, [run]] = await Promise.all([
    ratingsOf(me),
    board('pattern', me, 5),
    me ? recentDuels(me, 4) : [],
    today(),
    me
      ? db()
          .select()
          .from(dailyRuns)
          .where(and(eq(dailyRuns.learnerId, me), eq(dailyRuns.day, day)))
      : [],
  ]);
  return (
    <div className="grid gap-3 sm:gap-5">
      <section className="grid gap-3 sm:gap-5 lg:grid-cols-2">
        {(['pattern', 'code'] as const).map((mode) => {
          const mine = r[mode];
          return (
            <div
              key={mode}
              className={`tile relative flex min-h-80 flex-col p-7 ${mode === 'pattern' ? 'poster text-white' : 'bg-ink text-white'}`}
            >
              <div className="flex items-center gap-2.5">
                <LeagueBadge name={mine.league.name} className="size-7" />
                <span className="font-semibold">
                  {mine.league.name} · {mine.rating}
                </span>
              </div>
              <h2 className="mt-5 text-[2.6rem] leading-[0.92] font-extrabold tracking-[-0.035em]">
                {MODES[mode].name}
              </h2>
              <p className="mt-2 max-w-[30ch] text-white/80">{MODES[mode].about}</p>
              <div className="relative z-10 mt-auto flex flex-wrap gap-2.5 pt-6">
                <Link href={`/play/${mode}`} className="btn btn-white h-12 px-7 text-base">
                  Play ranked
                </Link>
                <Link
                  href={`/play/${mode}?friend=1`}
                  className="btn h-12 rounded-full border border-white/35 px-5 text-base text-white hover:bg-white/10"
                >
                  Challenge a friend
                </Link>
              </div>
              <Pip
                still
                mood={mode === 'pattern' ? 'curious' : 'thinking'}
                className="peek absolute! -right-10 -bottom-16 size-52 max-lg:hidden"
                glasses={mode === 'code'}
              />
            </div>
          );
        })}
      </section>

      <section className="grid gap-3 sm:gap-5 md:grid-cols-3">
        <Link href="/daily" className="tile paper flex min-h-60 flex-col p-7">
          <span className="text-soft">Daily problem · {day}</span>
          <span className="mt-2 font-display text-[2rem] leading-[0.95] font-extrabold tracking-[-0.025em]">
            {daily.title}
          </span>
          <span className="mt-auto flex items-end justify-between gap-4 pt-5">
            <span className="text-soft">
              {run?.ms != null
                ? `Solved in ${time(run.ms)}`
                : run
                  ? 'Your clock is running'
                  : `${stats.dailySolved} solved it today`}
            </span>
            <span className="go" aria-hidden="true">
              <Arrow className="size-6" />
            </span>
          </span>
        </Link>
        <Link href="/sprint" className="tile relative flex min-h-60 flex-col bg-sky p-7 text-ink">
          <span className="font-display text-[2rem] leading-[0.95] font-extrabold tracking-[-0.025em]">
            Pattern sprint
          </span>
          <span className="mt-2 max-w-[22ch]">60 seconds. Three misses and you're out.</span>
          <Pip still mood="surprised" className="peek absolute! -right-6 -bottom-14 size-48" />
        </Link>
        <div className="tile flex min-h-60 flex-col border border-line p-7">
          <h2 className="text-[2rem] leading-[0.95] font-extrabold tracking-[-0.025em]">
            No clock, no rating
          </h2>
          <ul className="mt-auto grid gap-2.5 pt-5">
            <li>
              <Link href="/games" className="link flex justify-between">
                Little games <span>Daily mix</span>
              </Link>
            </li>
            <li>
              <Link href="/play/practice" className="link flex justify-between">
                Guess the pattern <span>Practice</span>
              </Link>
            </li>
            <li>
              <Link href="/learn" className="link flex justify-between">
                Solve with Pip <span>273 problems</span>
              </Link>
            </li>
            <li>
              <Link href="/interview" className="link flex justify-between">
                Mock interviews <span>4 styles</span>
              </Link>
            </li>
          </ul>
        </div>
      </section>

      {wins.week.length > 0 && <StreakCard {...wins} />}

      <section className="grid gap-3 sm:gap-5 lg:grid-cols-[1.2fr_1fr]">
        <div className="tile border border-line p-6">
          <div className="flex items-baseline justify-between">
            <h2 className="text-2xl">Top pattern duelists</h2>
            <Link href="/leaderboard" className="link">
              All
            </Link>
          </div>
          <ol className="mt-4 grid gap-1">
            {top.list.length ? (
              top.list.map((p) => (
                <li
                  key={p.id}
                  className={`flex items-center gap-3 rounded-xl px-2 py-2 ${p.id === me ? 'bg-raised' : ''}`}
                >
                  <span className="w-6 text-soft tabular-nums">{p.rank}</span>
                  <Avatar name={p.name} image={p.image} className="size-8 text-[12px]" />
                  <span className="flex-1 truncate">{p.name}</span>
                  <span className="font-semibold tabular-nums">{p.value}</span>
                </li>
              ))
            ) : (
              <li className="py-6 text-soft">Nobody yet. Win one duel and you're on top.</li>
            )}
          </ol>
        </div>
        <div className="tile border border-line p-6">
          <h2 className="text-2xl">Your last duels</h2>
          <ul className="mt-4 grid gap-1">
            {recent.length ? (
              recent.map((d) => (
                <li key={d.id}>
                  <Link
                    href={`/duel/${d.id}`}
                    className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-panel"
                  >
                    <span
                      className={`w-12 font-semibold ${d.result === 'win' ? 'text-good' : d.result === 'loss' ? 'text-bad' : 'text-soft'}`}
                    >
                      {d.result === 'win' ? 'Won' : d.result === 'loss' ? 'Lost' : 'Draw'}
                    </span>
                    <span className="flex-1 truncate">
                      vs {d.opponent} <span className="text-soft">· {MODES[d.mode].short}</span>
                    </span>
                    <span className="tabular-nums text-soft">
                      {d.change > 0 ? `+${d.change}` : d.change}
                    </span>
                  </Link>
                </li>
              ))
            ) : (
              <li className="py-6 text-soft">Your duels will show up here.</li>
            )}
          </ul>
        </div>
      </section>
      <p className="text-[13px] text-soft">
        Today: {stats.duels} {stats.duels === 1 ? 'duel' : 'duels'} played by {stats.players}{' '}
        {stats.players === 1 ? 'player' : 'players'}. The daily problem changes at midnight UTC.
      </p>
    </div>
  );
}
