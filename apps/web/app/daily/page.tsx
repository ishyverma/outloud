import { and, dailyRuns, eq } from '@outloud/db';
import { COMPANY_NAMES } from '@outloud/problems';
import type { Metadata } from 'next';
import { time } from '@/components/hub';
import { Pip } from '@/components/pip';
import { Avatar } from '@/components/player';
import { StartDaily } from '@/components/start-daily';
import { utcDay } from '@/lib/game';
import { board } from '@/lib/server/boards';
import { db } from '@/lib/server/db';
import { currentLearner } from '@/lib/server/learner';
import { dailyProblem } from '@/lib/server/picks';

export const metadata: Metadata = { title: 'Daily problem' };
export const dynamic = 'force-dynamic';

export default async function Daily() {
  const me = await currentLearner();
  const day = utcDay();
  const p = dailyProblem(day);
  const [[run], top] = await Promise.all([
    me
      ? db()
          .select()
          .from(dailyRuns)
          .where(and(eq(dailyRuns.learnerId, me), eq(dailyRuns.day, day)))
      : Promise.resolve([]),
    board('daily', me, 20),
  ]);
  const midnight = Date.parse(`${day}T00:00:00Z`) + 86_400_000;
  const hours = Math.ceil((midnight - Date.now()) / 3_600_000);
  return (
    <main className="mx-auto grid max-w-4xl gap-5 px-4 pt-6 pb-24 sm:px-6">
      <section className="poster relative min-h-80 overflow-hidden rounded-[2rem] p-7 text-white sm:p-10">
        <p className="text-lg font-medium text-white/85">Daily problem · {day}</p>
        <h1 className="mt-2 max-w-[12ch] text-[clamp(2.6rem,8vw,4.6rem)] leading-[0.88] font-extrabold tracking-[-0.035em]">
          {p.title}
        </h1>
        <p className="mt-3 text-white/85">
          {p.difficulty} ·{' '}
          {p.companies
            .slice(0, 3)
            .map((c) => COMPANY_NAMES[c])
            .join(', ')}
        </p>
        <div className="relative z-10 mt-8">
          {run?.ms != null ? (
            <p className="font-display text-3xl font-bold">Solved in {time(run.ms)}</p>
          ) : (
            <StartDaily label={run ? 'Keep going' : 'Start the clock'} />
          )}
        </div>
        <Pip
          still
          mood={run?.ms != null ? 'proud' : 'curious'}
          className="absolute! -right-8 -bottom-16 size-72 max-sm:size-52"
        />
      </section>
      <p className="text-soft">
        Everyone gets the same problem. Your time runs from when you start until your first accepted
        submission. A new one comes in {hours} {hours === 1 ? 'hour' : 'hours'}.
      </p>
      <section className="tile border border-line p-6">
        <h2 className="text-2xl">Fastest today</h2>
        <ol className="mt-4 grid gap-1">
          {top.list.length ? (
            top.list.map((r) => (
              <li
                key={r.id}
                className={`flex items-center gap-3 rounded-xl px-2 py-2 ${r.id === me ? 'bg-raised' : ''}`}
              >
                <span className="w-6 text-soft tabular-nums">{r.rank}</span>
                <Avatar name={r.name} image={r.image} className="size-8 text-[12px]" />
                <span className="flex-1 truncate">{r.name}</span>
                <span className="font-semibold tabular-nums">{time(r.value)}</span>
              </li>
            ))
          ) : (
            <li className="py-6 text-soft">Nobody has solved it yet today. Be first.</li>
          )}
        </ol>
      </section>
    </main>
  );
}
