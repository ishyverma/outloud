import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { z } from 'zod';
import { Sprint } from '@/components/sprint';
import { sprintToBeat } from '@/lib/server/games';
import { currentLearner } from '@/lib/server/learner';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ id: string }> };
const find = cache(async (id: string) =>
  z.uuid().safeParse(id).success ? sprintToBeat(id) : undefined,
);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = await find((await params).id);
  if (!s) return { title: 'Challenge' };
  return {
    title: `Beat ${s.name}'s ${s.score}`,
    description: 'Same questions, 60 seconds. Name the pattern behind each problem.',
    robots: { index: false },
  };
}

export default async function Beat({ params }: Props) {
  const s = await find((await params).id);
  if (!s) notFound();
  const me = await currentLearner();
  return <Sprint best={0} target={{ id: s.id, name: s.name, score: s.score, mine: s.by === me }} />;
}
