import { COMPANIES, getProblem, PATTERNS, PROBLEMS } from '@outloud/problems';
import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Check, Flame } from '@/components/icons';
import { LeagueBar } from '@/components/league';
import { NameField, SignOut } from '@/components/name-field';
import { Piece } from '@/components/pieces';
import { Avatar } from '@/components/player';
import { SignIn } from '@/components/sign-in';
import { YourData } from '@/components/your-data';
import { MODES } from '@/lib/game';
import { googleReady } from '@/lib/server/auth';
import { badges, ratingsOf, recentDuels } from '@/lib/server/boards';
import { currentLearner, whoIs } from '@/lib/server/learner';
import { learningState } from '@/lib/server/learning';

export const metadata: Metadata = { title: 'You' };
export const dynamic = 'force-dynamic';

const day = new Intl.DateTimeFormat('en', { day: 'numeric', month: 'long' });

const ICON: Record<string, ReactNode> = {
  solve: <path d="M5 12.500l4.500 4.500L19 7.500" />,
  streak: (
    <path d="M12.500 2.500c.7 4.200 6.300 6.300 6.300 12.200a6.800 6.800 0 0 1-13.600 0c0-2.700 1.300-4.600 2.900-6 .1 1.900.8 3.100 2 3.700-.7-3.600.1-7.300 2.400-9.900z" />
  ),
  duel: <path d="M5 19l8-8M14.500 4.500L19 5l.5 4.500L11 18l-4.500-4.500zM4 15l5 5" />,
  sprint: <path d="M13 3L5 13.500h6L10 21l8-10.500h-6z" />,
  daily: <path d="M4.500 6.500h15v13h-15zM4.500 10.500h15M8.500 4v4M15.500 4v4" />,
  league: <path d="M12 3l7 2.500V11c0 4.500-3 7.700-7 10-4-2.300-7-5.500-7-10V5.500z" />,
  interview: <path d="M5 6.500h14v9H9l-4 3.500z" />,
};

export default async function You() {
  const me = await currentLearner();
  const [state, person, r, recent] = await Promise.all([
    learningState(),
    me ? whoIs(me) : undefined,
    ratingsOf(me),
    me ? recentDuels(me, 6) : [],
  ]);
  const { solved, due, upcoming, past, wins } = state;
  const earned = await badges(me, { solved: solved.size, longestStreak: wins.longest });
  const patterns = PATTERNS.map((name) => {
    const all = PROBLEMS.filter((p) => p.pattern === name);
    return { name, total: all.length, done: all.filter((p) => solved.has(p.slug)).length };
  });
  const name = person?.name ?? 'Guest';
  return (
    <main className="mx-auto max-w-5xl px-4 pt-8 pb-24 sm:px-6">
      <section className="flex flex-wrap items-center gap-5">
        <Avatar name={name} image={person?.image} className="size-20 text-2xl" />
        <div className="min-w-0">
          <h1 className="text-[clamp(2.4rem,6vw,3.6rem)] leading-[0.95] font-extrabold tracking-[-0.035em]">
            {name}
          </h1>
          <p className="mt-1 text-soft">
            {person?.signedIn ? (
              <>
                Signed in with Google. <SignOut />
              </>
            ) : (
              'Playing as a guest. Your progress lives in this browser.'
            )}
          </p>
        </div>
      </section>

      {!person?.signedIn && (
        <section className="poster mt-6 flex flex-wrap items-center gap-x-8 gap-y-4 rounded-[1.75rem] px-7 py-6 text-white">
          <p className="max-w-[44ch] text-lg font-medium">
            Sign in to keep your rating, streak and solved problems on every device. Everything you
            did as a guest comes with you.
          </p>
          <SignIn ready={googleReady()} />
        </section>
      )}

      <section className="mt-8 grid gap-3 sm:gap-5 md:grid-cols-3">
        {(['pattern', 'code'] as const).map((m) => (
          <div key={m} className="tile border border-line p-6">
            <p className="text-soft">{MODES[m].name}</p>
            <p className="mt-1 font-display text-5xl font-extrabold tracking-[-0.03em] tabular-nums">
              {r[m].rating}
            </p>
            <p className="mt-1 text-[13px] text-soft">
              {r[m].games
                ? `${r[m].wins} of ${r[m].games} won · best ${r[m].best}`
                : 'No games yet'}
            </p>
            <LeagueBar rating={r[m].rating} className="mt-5" />
          </div>
        ))}
        <div className="tile bg-ink p-6 text-white">
          <p className="flex items-center gap-2 text-white/75">
            <Flame className="size-5 text-[#7fa1ff]" /> Streak
          </p>
          <p className="mt-1 font-display text-5xl font-extrabold tracking-[-0.03em]">
            {wins.streak}
          </p>
          <p className="mt-1 text-[13px] text-white/70">
            {wins.longest > wins.streak ? `Longest ${wins.longest} days · ` : ''}
            {solved.size} solved · {wins.points} points
          </p>
          <p className="mt-5 flex items-center gap-2 text-[14px] text-white/85">
            <Piece name="shield" className="size-7" />
            {wins.shields
              ? `${wins.shields} ${wins.shields === 1 ? 'shield' : 'shields'} for days you miss`
              : 'No shields left. Seven days earns one.'}
          </p>
        </div>
      </section>

      {me && (
        <section className="mt-6">
          <h2 className="text-3xl">Leaderboard name</h2>
          <div className="mt-3">
            <NameField name={name} />
          </div>
        </section>
      )}

      <section className="mt-12">
        <h2 className="text-3xl">
          Badges{' '}
          <span className="text-xl text-soft">
            {earned.filter((b) => b.earned).length} of {earned.length}
          </span>
        </h2>
        <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {earned.map((b) => (
            <li
              key={b.id}
              className={`flex flex-col items-start gap-3 rounded-2xl p-4 ${b.earned ? 'bg-sky text-ink' : 'border border-dashed border-line text-soft'}`}
            >
              <span
                className={`grid size-11 place-items-center rounded-full ${b.earned ? 'bg-pip text-white' : 'bg-raised'}`}
              >
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  className="size-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  {ICON[b.icon]}
                </svg>
              </span>
              <span>
                <span className="block font-semibold">{b.name}</span>
                <span className="block text-[13px] opacity-80">{b.about}</span>
              </span>
              <span className="sr-only">{b.earned ? 'Earned' : 'Not yet'}</span>
            </li>
          ))}
        </ul>
      </section>

      {recent.length > 0 && (
        <section className="mt-12">
          <h2 className="text-3xl">Recent duels</h2>
          <ul className="mt-4">
            {recent.map((d) => (
              <li key={d.id} className="border-t border-line">
                <Link
                  href={`/duel/${d.id}`}
                  className="-mx-3 flex items-center gap-4 rounded-xl px-3 py-3 hover:bg-panel"
                >
                  <span
                    className={`w-12 font-semibold ${d.result === 'win' ? 'text-good' : d.result === 'loss' ? 'text-bad' : 'text-soft'}`}
                  >
                    {d.result === 'win' ? 'Won' : d.result === 'loss' ? 'Lost' : 'Draw'}
                  </span>
                  <span className="flex-1 truncate">
                    vs {d.opponent} <span className="text-soft">· {MODES[d.mode].name}</span>
                  </span>
                  <span className="text-soft tabular-nums">
                    {d.change > 0 ? `+${d.change}` : d.change} · {day.format(d.at)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-12">
        <h2 className="text-3xl">Reviews</h2>
        <p className="mt-1 max-w-[62ch] text-soft">
          {solved.size
            ? 'Each one comes back just before you would forget it. Hints and failed tries bring it back sooner.'
            : 'Solve a problem and it will come back here just before you would forget it.'}
        </p>
        <ul className="mt-4">
          {[...due, ...upcoming].slice(0, 12).map((c) => (
            <li key={c.problemSlug} className="border-t border-line">
              <Link
                href={`/problems/${c.problemSlug}`}
                className="-mx-3 flex justify-between gap-4 rounded-xl px-3 py-2.5 hover:bg-panel"
              >
                <span>{getProblem(c.problemSlug)?.title}</span>
                <span className={`shrink-0 ${due.includes(c) ? 'font-semibold' : 'text-soft'}`}>
                  {due.includes(c) ? 'Due now' : day.format(c.due)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-12">
        <h2 className="text-3xl">Patterns</h2>
        <ul className="mt-4 grid gap-x-10 gap-y-3 sm:grid-cols-2">
          {patterns.map((p) => (
            <li key={p.name}>
              <div className="flex justify-between gap-3">
                <span className="flex items-center gap-1.5">
                  {p.name}
                  {p.done === p.total && <Check className="size-4 text-good" />}
                </span>
                <span className="shrink-0 text-soft tabular-nums">
                  {p.done} of {p.total}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-raised">
                <div
                  className="h-full rounded-full bg-pip"
                  style={{ width: `${(100 * p.done) / p.total}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      </section>

      {past.length > 0 && (
        <section className="mt-12">
          <h2 className="text-3xl">Mock interviews</h2>
          <ul className="mt-4">
            {past.map((i) => (
              <li key={i.id} className="border-t border-line">
                <Link
                  href={`/interview/${i.id}`}
                  className="-mx-3 flex justify-between gap-4 rounded-xl px-3 py-2.5 hover:bg-panel"
                >
                  <span>
                    {COMPANIES[i.company].name}, {day.format(i.startedAt)}
                  </span>
                  <span className="text-soft">
                    {i.report
                      ? 'Read the report'
                      : i.endedAt
                        ? 'Report not written'
                        : 'In progress'}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <YourData signedIn={person?.signedIn} />
    </main>
  );
}
