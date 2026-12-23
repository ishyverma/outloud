import { COMPANY_NAMES, PROBLEMS } from '@outloud/problems';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Catalogue } from '@/components/catalogue';
import { Arrow } from '@/components/icons';
import { Pip } from '@/components/pip';
import { learningState, nextProblem } from '@/lib/server/learning';

export const metadata: Metadata = { title: 'Learn' };
export const dynamic = 'force-dynamic';

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function Learn({ searchParams }: Props) {
  const state = await learningState();
  const { problem, reason } = nextProblem(state);
  return (
    <main className="mx-auto max-w-6xl px-4 pt-6 pb-24 sm:px-6">
      <section className="grid gap-3 sm:gap-5 md:grid-cols-[1.4fr_1fr]">
        <Link
          href={`/problems/${problem.slug}`}
          className="tile poster relative flex min-h-72 flex-col p-7 text-white"
        >
          <span className="text-white/80">{reason}</span>
          <span className="mt-2 max-w-[14ch] font-display text-[clamp(2.4rem,5vw,3.4rem)] leading-[0.9] font-extrabold tracking-[-0.035em]">
            {problem.title}
          </span>
          <span className="mt-3 text-white/80">
            {problem.difficulty} ·{' '}
            {problem.companies
              .slice(0, 3)
              .map((c) => COMPANY_NAMES[c])
              .join(', ')}
          </span>
          <span className="relative z-10 mt-auto pt-6">
            <span className="btn btn-white h-12 px-6 text-base">
              Solve it with Pip <Arrow className="size-5" />
            </span>
          </span>
          <Pip
            still
            mood="wave"
            className="peek absolute! -right-8 -bottom-16 size-72 max-sm:size-52"
          />
        </Link>
        <div className="tile paper flex flex-col p-7">
          <span className="font-display text-[2rem] leading-[0.95] font-extrabold tracking-[-0.025em]">
            {PROBLEMS.length} problems
          </span>
          <span className="mt-2 text-soft">
            17 patterns, in four languages. Each one is matched to the well-known question it
            trains, with Blind 75 and NeetCode 150 tags.
          </span>
          <span className="mt-auto pt-5 text-soft">
            {state.solved.size} solved · {state.due.length} to review
          </span>
        </div>
      </section>
      <div className="mt-16">
        <Catalogue
          here={problem.pattern}
          start={await searchParams}
          problems={PROBLEMS.map((p) => ({
            slug: p.slug,
            title: p.title,
            difficulty: p.difficulty,
            pattern: p.pattern,
            classic: p.classic,
            companies: p.companies,
            sheets: p.sheets,
            solved: state.solved.has(p.slug),
          }))}
        />
      </div>
    </main>
  );
}
