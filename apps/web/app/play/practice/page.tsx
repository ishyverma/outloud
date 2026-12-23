import type { Metadata } from 'next';
import { Game } from '@/components/game';
import { newRounds } from '@/lib/server/rounds';

export const metadata: Metadata = { title: 'Guess the pattern' };
export const dynamic = 'force-dynamic';

export default function Play() {
  const rounds = newRounds();
  return <Game key={rounds.map((r) => r.slug).join()} rounds={rounds} />;
}
