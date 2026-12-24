import type { Metadata } from 'next';
import Link from 'next/link';
import { Flame } from '@/components/flame';
import { Check } from '@/components/icons';
import { Piece } from '@/components/pieces';
import { Pip } from '@/components/pip';
import { SetGoal } from '@/components/set-goal';
import { currentLearner } from '@/lib/server/learner';
import { calendarOf } from '@/lib/server/learning';
import { MOST_SHIELDS, monthOf, SHIELD_EVERY } from '@/lib/wins';

export const metadata: Metadata = { title: 'Your streak' };
export const dynamic = 'force-dynamic';

const title = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const HEADS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

export default async function Streak({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const me = await currentLearner();
  const s = await calendarOf(me);
  const asked = (await searchParams).month;
  const month = asked && /^\d{4}-(0[1-9]|1[0-2])$/.test(asked) ? asked : s.today.slice(0, 7);
  const { weeks, before, after } = monthOf(month, s.days, s.saved);
  const lit = s.days.has(s.today);
  const inMonth = (set: Set<string>) => [...set].filter((d) => d.startsWith(month)).length;
  const goal = s.goal && s.goal > s.streak ? s.goal : undefined;
  return (
    <main className="pb-24">
      <section
        className={`relative overflow-hidden ${s.streak ? 'bg-[#ff9a0a] text-white' : 'bg-raised'}`}
      >
        <div className="mx-auto flex max-w-3xl items-end justify-between px-5 pt-8 sm:px-6">
          <div className="pb-8">
            <h1>
              <span
                className={`block text-[clamp(5.5rem,20vw,9rem)] leading-[0.8] font-extrabold tracking-[-0.01em] ${s.streak ? 'streak-big' : 'text-faint'}`}
              >
                {s.streak}
              </span>
              <span className="mt-3 block text-3xl font-extrabold">day streak</span>
            </h1>
            <p className={`mt-3 max-w-[24ch] text-lg ${s.streak ? 'text-white/95' : 'text-soft'}`}>
              {lit
                ? 'Today is in. See you tomorrow.'
                : s.streak
                  ? 'One game today and it grows.'
                  : 'Play one game and it starts today.'}
            </p>
          </div>
          <div className="relative -mb-3 flex items-end" aria-hidden="true">
            <Flame lit={lit} className="w-[clamp(8rem,26vw,13rem)]" />
            <Pip
              mood={lit ? 'happy' : s.streak ? 'curious' : 'wave'}
              look={-0.7}
              className="-ml-14 size-[clamp(7rem,20vw,11rem)] max-sm:-mr-4"
            />
          </div>
        </div>
      </section>

      <div className="mx-auto mt-6 grid max-w-3xl gap-4 px-5 sm:px-6">
        {!lit && (
          <Link href="/games/mix" className="btn btn-pip h-14 rounded-2xl text-lg">
            Play today's mix
          </Link>
        )}
        <section className="rounded-[1.4rem] border-2 border-line p-5">
          {goal ? (
            <>
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="text-xl">Your goal: {goal} days</h2>
                <span className="text-soft tabular-nums">{goal - s.streak} to go</span>
              </div>
              <div className="gauge gauge-warm mt-3">
                <span style={{ ['--at' as string]: Math.max(0.04, s.streak / goal) }} />
              </div>
            </>
          ) : (
            <SetGoal streak={s.streak} reached={Boolean(s.goal && s.goal === s.streak)} />
          )}
        </section>

        <section>
          <div className="mt-4 flex items-center justify-between">
            <h2 className="text-2xl">{title.format(new Date(`${month}-01`))}</h2>
            <nav className="flex gap-1" aria-label="Months">
              <Link
                href={`/streak?month=${before}`}
                scroll={false}
                aria-label="The month before"
                className="link grid size-10 place-items-center text-2xl"
              >
                ‹
              </Link>
              {after <= s.today.slice(0, 7) && (
                <Link
                  href={`/streak?month=${after}`}
                  scroll={false}
                  aria-label="The month after"
                  className="link grid size-10 place-items-center text-2xl"
                >
                  ›
                </Link>
              )}
            </nav>
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-3">
            {(
              [
                ['flame', inMonth(s.days), 'days practised'],
                ['shield', inMonth(s.saved), 'saved by a shield'],
              ] as const
            ).map(([icon, n, label]) => (
              <div
                key={icon}
                className="flex items-center gap-3 rounded-[1.1rem] border-2 border-line px-4 py-3"
              >
                <Piece name={icon} className="size-9 shrink-0" />
                <div>
                  <dd className="font-display text-2xl leading-none font-extrabold">{n}</dd>
                  <dt className="mt-1 text-[14px] text-soft">{label}</dt>
                </div>
              </div>
            ))}
          </dl>
          <table className="mt-3 w-full table-fixed border-separate border-spacing-y-1.5 rounded-[1.4rem] border-2 border-line p-3 text-center sm:p-5">
            <thead>
              <tr>
                {HEADS.map((h) => (
                  <th key={h} scope="col" className="pb-1 font-semibold text-soft">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {weeks.map((week, w) => {
                const on = (i: number) => Boolean(week[i]?.on);
                const whole = week.every((d) => d?.on);
                return (
                  <tr key={w}>
                    {week.map((d, i) => (
                      <td key={i} className="p-0">
                        {d && (
                          <span
                            className={`relative grid h-10 place-items-center font-semibold tabular-nums ${d.on ? 'text-white' : d.day === s.today ? '' : 'text-faint'}`}
                          >
                            {d.on && (
                              <span
                                className={`week-fill absolute inset-y-0 ${on(i - 1) ? '-left-px' : 'left-[calc(50%-1.250rem)] rounded-l-full'} ${on(i + 1) ? '-right-px' : 'right-[calc(50%-1.250rem)] rounded-r-full'}`}
                                data-whole={whole || undefined}
                              />
                            )}
                            {!d.on && d.day === s.today && (
                              <span className="absolute size-10 rounded-full bg-raised" />
                            )}
                            <span className="relative">
                              {d.saved ? (
                                <Piece name="shield" className="size-7" />
                              ) : (
                                Number(d.day.slice(8))
                              )}
                            </span>
                            {d.on && <span className="sr-only">, practised</span>}
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>

        <section className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-[1.4rem] border-2 border-line p-5">
            <div className="flex gap-1.5">
              {Array.from({ length: MOST_SHIELDS }, (_, i) => (
                <Piece
                  key={i}
                  name="shield"
                  className={`size-11 ${i < s.shields ? '' : 'opacity-25 grayscale'}`}
                />
              ))}
            </div>
            <h2 className="mt-3 text-xl">
              {s.shields} of {MOST_SHIELDS} shields
            </h2>
            <p className="mt-1 text-soft">
              Miss a day and one is used by itself. Every {SHIELD_EVERY} days of practice earns
              another. They can't be bought.
            </p>
          </div>
          <div className="rounded-[1.4rem] border-2 border-line p-5">
            <span className="grid size-11 place-items-center rounded-full bg-[#ff9a0a] text-white">
              <Check className="size-6 [stroke-width:3.500]" />
            </span>
            <h2 className="mt-3 text-xl">
              Longest: {s.longest} {s.longest === 1 ? 'day' : 'days'}
            </h2>
            <p className="mt-1 text-soft">
              {s.longest > s.streak
                ? `${s.longest - s.streak + 1} more and you beat it.`
                : 'You are on your best run right now.'}{' '}
              Missing one day hardly changes a habit. Coming back is what counts.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
