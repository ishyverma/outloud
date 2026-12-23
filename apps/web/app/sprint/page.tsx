import { and, eq, sprints, sql } from '@outloud/db';
import type { Metadata } from 'next';
import { Sprint } from '@/components/sprint';
import { db } from '@/lib/server/db';
import { currentLearner } from '@/lib/server/learner';

export const metadata: Metadata = { title: 'Pattern sprint' };
export const dynamic = 'force-dynamic';

export default async function SprintPage() {
  const me = await currentLearner();
  const [row] = me
    ? await db()
        .select({ best: sql<number>`coalesce(max(${sprints.score}), 0)`.mapWith(Number) })
        .from(sprints)
        .where(
          and(
            eq(sprints.learnerId, me),
            sql`${sprints.beats} is null`,
            sql`${sprints.startedAt} >= date_trunc('day', now() at time zone 'utc') at time zone 'utc'`,
          ),
        )
    : [];
  return <Sprint best={row?.best ?? 0} />;
}
