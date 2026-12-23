import { and, asc, eq, isNull, messages } from '@outloud/db';
import { getProblem, toPublic } from '@outloud/problems';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Workspace } from '@/components/workspace';
import { db } from '@/lib/server/db';
import { currentLearner } from '@/lib/server/learner';
import { learningState } from '@/lib/server/learning';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: getProblem((await params).slug)?.title };
}

export default async function ProblemPage({ params }: Props) {
  const problem = getProblem((await params).slug);
  if (!problem) notFound();
  const learnerId = await currentLearner();
  const past = learnerId
    ? await db()
        .select({ id: messages.id, role: messages.role, text: messages.text })
        .from(messages)
        .where(
          and(
            eq(messages.learnerId, learnerId),
            eq(messages.problemSlug, problem.slug),
            isNull(messages.interviewId),
          ),
        )
        .orderBy(asc(messages.createdAt))
    : [];
  const { wins } = await learningState();
  return (
    <Workspace
      key={problem.slug}
      problems={[toPublic(problem)]}
      past={past.slice(-30)}
      points={wins.points}
    />
  );
}
