import { PROBLEMS } from '@outloud/problems';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Quests } from '@/components/arcade/quests';
import { Catalogue } from '@/components/catalogue';
import { Arrow } from '@/components/icons';
import { Piece } from '@/components/pieces';
import { Pip } from '@/components/pip';
import { arcadeState } from '@/lib/server/arcade';
import { currentLearner } from '@/lib/server/learner';
import { learningState, nextProblem } from '@/lib/server/learning';

export const metadata: Metadata = { title: 'Learn' };
export const dynamic = 'force-dynamic';

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function Learn({ searchParams }: Props) {
  const [state, arcade] = await Promise.all([
    learningState(),
    currentLearner().then((me) => arcadeState(me)),
  ]);
  const { problem, reason } = nextProblem(state);
  return (
    <main className="mx-auto grid max-w-5xl gap-x-14 px-4 pt-4 pb-24 sm:px-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <h1 className="sr-only">Learn</h1>
      <Catalogue
        here={problem.pattern}
        next={problem.slug}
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
      <aside className="grid content-start gap-4 self-start max-lg:mt-10 lg:sticky lg:top-4">
        <Link
          href={`/problems/${problem.slug}`}
          className="tile poster relative flex min-h-52 flex-col p-6 text-white"
        >
          <span className="text-white/80">{reason}</span>
          <span className="mt-1 max-w-[11ch] font-display text-[1.9rem] leading-[0.95] font-extrabold tracking-[-0.03em]">
            {problem.title}
          </span>
          <span className="relative z-10 mt-auto pt-5">
            <span className="btn btn-white h-11 px-5">
              Solve it <Arrow className="size-5" />
            </span>
          </span>
          <Pip still mood="wave" className="peek absolute! -right-7 -bottom-12 size-44" />
        </Link>
        <div className="rounded-[1.4rem] border-2 border-line p-5">
          <div className="flex items-baseline justify-between">
            <h2 className="text-xl">Today's quests</h2>
            <Link href="/games" className="link text-[14px]">
              Games
            </Link>
          </div>
          <div className="mt-4">
            <Quests quests={arcade.quests} />
          </div>
        </div>
        <Link
          href="/you"
          className="flex items-center gap-4 rounded-[1.4rem] border-2 border-line p-5 transition-colors hover:bg-panel"
        >
          <Piece name="star" className="size-11 shrink-0" />
          <span>
            <span className="block font-semibold">
              {state.solved.size} of {PROBLEMS.length} solved
            </span>
            <span className="block text-[14px] text-soft">
              {state.due.length
                ? `${state.due.length} to review, before you forget`
                : 'Nothing to review today'}
            </span>
          </span>
        </Link>
      </aside>
    </main>
  );
}
