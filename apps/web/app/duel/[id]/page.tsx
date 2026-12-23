import { getProblem, toPublic } from '@outloud/problems';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { Duel } from '@/components/duel';
import { duelView } from '@/lib/server/games';
import { currentLearner } from '@/lib/server/learner';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Duel' };

export default async function DuelPage({ params }: { params: Promise<{ id: string }> }) {
  const id = z.uuid().safeParse((await params).id);
  const me = await currentLearner();
  const view = id.success && me ? await duelView(id.data, me) : undefined;
  if (!view) notFound();
  const p = view.problemSlug ? getProblem(view.problemSlug) : undefined;
  return <Duel view={view} problem={p && toPublic(p)} />;
}
