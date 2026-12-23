import type { Metadata } from 'next';
import Link from 'next/link';
import { GameCards } from '@/components/arcade/cards';
import { ChestBody } from '@/components/arcade/chest';
import { Quests } from '@/components/arcade/quests';
import { Shelf } from '@/components/arcade/shelf';
import { Arrow } from '@/components/icons';
import { type Landing, Shower } from '@/components/pieces';
import { Pip } from '@/components/pip';
import { allDone } from '@/lib/arcade/quests';
import { arcadeState } from '@/lib/server/arcade';
import { currentLearner } from '@/lib/server/learner';

export const metadata: Metadata = {
  title: 'Little games',
  description: 'Seven one-minute games that train the ideas behind data structures and algorithms.',
};
export const dynamic = 'force-dynamic';

const FALL: Landing[] = [
  ['coin', 58, 10, 3.2, -12],
  ['bug', 90, 12, 3.4, 14],
  ['tree', 50, 52, 3.4, 10],
  ['star', 72, 5, 2.4, 8],
  ['hash', 91, 56, 3.2, -10],
];

export default async function Games() {
  const { quests, chests, mixed } = await arcadeState(await currentLearner());
  const open = allDone(quests);
  return (
    <main className="mx-auto max-w-6xl px-4 pt-6 pb-24 sm:px-6">
      <div className="grid gap-3 sm:gap-5 lg:grid-cols-[1.45fr_1fr]">
        <section className="poster relative flex min-h-80 flex-col overflow-hidden rounded-[2.25rem] p-7 text-white sm:p-10">
          <Shower pieces={FALL} className="max-sm:hidden" />
          <h1 className="relative z-10 text-[clamp(3rem,7vw,5rem)] leading-[0.86] font-extrabold tracking-[-0.045em]">
            Daily
            <br />
            mix
          </h1>
          <p className="relative z-10 mt-4 max-w-[26ch] text-lg text-white/90">
            {mixed
              ? 'Today’s is done. Extra ones are different every time.'
              : 'Eight quick ones, a bit of everything. The same eight for everyone today.'}
          </p>
          <Link
            href="/games/mix"
            className="btn btn-white relative z-10 mt-auto h-13 self-start px-8 text-base"
          >
            {mixed ? 'Play an extra one' : 'Start'} <Arrow className="size-5" />
          </Link>
          <Pip
            mood={mixed ? 'proud' : 'wave'}
            className="absolute! right-[8%] -bottom-14 size-72 max-sm:-right-8 max-sm:size-52"
          />
        </section>
        <section className="tile flex flex-col border border-line p-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-[2rem] leading-[0.95] font-extrabold tracking-[-0.025em]">
                Today's quests
              </h2>
              <p className="mt-2 max-w-[24ch] text-soft">
                {open ? 'All done. New ones tomorrow.' : 'Finish all three to open the chest.'}
              </p>
            </div>
            <span className="scene -mt-2 block h-24 w-28 shrink-0" aria-hidden="true">
              <span className="block origin-top-left scale-[0.6] [transform-style:preserve-3d]">
                <ChestBody open={open} />
              </span>
            </span>
          </div>
          <div className="mt-auto pt-6">
            <Quests quests={quests} />
          </div>
        </section>
      </div>
      <h2 className="mt-16 text-[clamp(2.2rem,5vw,3.2rem)] leading-[0.92] font-extrabold tracking-[-0.035em]">
        Pick a little game
      </h2>
      <div className="mt-7">
        <GameCards />
      </div>
      <Shelf chests={chests} />
    </main>
  );
}
