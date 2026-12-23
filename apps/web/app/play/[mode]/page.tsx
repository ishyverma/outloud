import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { FindMatch, MakeChallenge } from '@/components/find-match';
import { type GameMode, MODES } from '@/lib/game';
import { ratingOf } from '@/lib/server/games';
import { currentLearner } from '@/lib/server/learner';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Finding an opponent' };

type Props = {
  params: Promise<{ mode: string }>;
  searchParams: Promise<{ friend?: string }>;
};

export default async function Find({ params, searchParams }: Props) {
  const { mode } = await params;
  if (!(mode in MODES)) notFound();
  if ((await searchParams).friend) return <MakeChallenge mode={mode as GameMode} />;
  const me = await currentLearner();
  const { rating } = me ? await ratingOf(me, mode as GameMode) : { rating: 1000 };
  return <FindMatch key={Date.now()} mode={mode as GameMode} rating={rating} />;
}
