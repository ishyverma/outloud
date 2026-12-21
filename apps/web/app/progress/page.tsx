import { COMPANIES, getProblem, PROBLEMS } from '@outloud/problems';
import type { Metadata } from 'next';
import Link from 'next/link';
import { YourData } from '@/components/your-data';
import { learningState } from '@/lib/server/learning';

export const metadata: Metadata = { title: 'Progress' };
export const dynamic = 'force-dynamic';

const day = new Intl.DateTimeFormat('en', { day: 'numeric', month: 'long' });

export default async function Progress() {
  const { solved, due, upcoming, past } = await learningState();
  const patterns = [...new Set(PROBLEMS.map((p) => p.pattern))].map((name) => {
    const all = PROBLEMS.filter((p) => p.pattern === name);
    return { name, total: all.length, done: all.filter((p) => solved.has(p.slug)).length };
  });
  return (
    <main className="mx-auto max-w-5xl px-4 pb-24 pt-8 sm:px-6">
      <h1 className="text-4xl sm:text-5xl">
        {solved.size ? `${solved.size} of ${PROBLEMS.length} solved` : 'Nothing solved yet'}
      </h1>
      <p className="mt-4 max-w-[60ch] text-lg text-soft">
        Each problem you solve comes back just before you would forget it. Hints and failed tries
        bring it back sooner.
      </p>
      <div className="mt-10 grid gap-10 md:grid-cols-2">
        <section>
          <h2 className="text-2xl">Reviews</h2>
          <ul className="mt-3 rounded-xl bg-paper">
            {[...due, ...upcoming].map((c) => (
              <li key={c.problemSlug} className="border-b border-wall last:border-0">
                <Link
                  href={`/problems/${c.problemSlug}`}
                  className="flex justify-between gap-4 px-4 py-3 hover:bg-pass-wash"
                >
                  <span>{getProblem(c.problemSlug)?.title}</span>
                  <span className="shrink-0 text-soft">
                    {due.includes(c) ? 'Due now' : day.format(c.due)}
                  </span>
                </Link>
              </li>
            ))}
            {!solved.size && (
              <li className="px-4 py-6 text-soft">
                Solve a problem and its first review will show up here.
              </li>
            )}
          </ul>
        </section>
        <section>
          <h2 className="text-2xl">Patterns</h2>
          <ul className="mt-3 grid gap-3 rounded-xl bg-paper p-4">
            {patterns.map((p) => (
              <li key={p.name}>
                <div className="flex justify-between">
                  <span>{p.name}</span>
                  <span className="text-soft">
                    {p.done} of {p.total}
                  </span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-wall">
                  <div
                    className="h-full bg-pass"
                    style={{ width: `${(100 * p.done) / p.total}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
      {past.length > 0 && (
        <section className="mt-10">
          <h2 className="text-2xl">Interviews</h2>
          <ul className="mt-3 rounded-xl bg-paper">
            {past.map((i) => (
              <li key={i.id} className="border-b border-wall last:border-0">
                <Link
                  href={`/interview/${i.id}`}
                  className="flex justify-between px-4 py-3 hover:bg-pass-wash"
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
      <YourData />
    </main>
  );
}
