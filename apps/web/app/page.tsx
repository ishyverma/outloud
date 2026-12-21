import { PROBLEMS } from '@outloud/problems';
import Link from 'next/link';
import { Catalogue } from '@/components/catalogue';
import { learningState, nextProblem } from '@/lib/server/learning';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const state = await learningState();
  const { problem, reason } = nextProblem(state);
  return (
    <main className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
      <section className="grid gap-8 rounded-2xl bg-board p-6 text-chalk sm:p-10 lg:grid-cols-[1fr_20rem] lg:items-end">
        <div>
          <h1 className="max-w-[16ch] text-4xl sm:text-6xl">
            Talk through the problem. Then code it.
          </h1>
          <p className="mt-5 max-w-[52ch] text-lg text-chalk-soft">
            A tutor listens while you think, asks the next useful question, and leaves the answer to
            you. Everything here is free.
          </p>
        </div>
        <div className="rounded-xl bg-board-lit p-5">
          <p className="text-chalk-soft">{reason}</p>
          <h2 className="mt-1 text-2xl">{problem.title}</h2>
          <p className="mt-1 text-chalk-soft">
            {problem.difficulty}, {problem.pattern.toLowerCase()}
          </p>
          <Link href={`/problems/${problem.slug}`} className="btn btn-chalk mt-5 w-full">
            Start this problem
          </Link>
        </div>
      </section>
      <Catalogue
        problems={PROBLEMS.map((p) => ({
          slug: p.slug,
          title: p.title,
          difficulty: p.difficulty,
          pattern: p.pattern,
          companies: p.companies,
          solved: state.solved.has(p.slug),
        }))}
      />
    </main>
  );
}
