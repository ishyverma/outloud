import { seedFrom } from '@outloud/problems/shared';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Play } from '@/components/arcade/play';
import { GAMES, isGame } from '@/lib/arcade/rounds';
import { arcadeState } from '@/lib/server/arcade';
import { currentLearner } from '@/lib/server/learner';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ game: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { game } = await params;
  return isGame(game) ? { title: GAMES[game].name, description: GAMES[game].about } : {};
}

export default async function Game({ params }: Props) {
  const { game } = await params;
  if (!isGame(game)) notFound();
  if (game !== 'mix') return <Play game={game} seed={Math.floor(Math.random() * 2 ** 31)} />;
  // Everyone gets the same mix each day. After that, a new one every time.
  const { today, mixed } = await arcadeState(await currentLearner());
  return (
    <Play
      game="mix"
      daily={!mixed}
      seed={mixed ? Math.floor(Math.random() * 2 ** 31) : seedFrom(`mix ${today}`)}
    />
  );
}
