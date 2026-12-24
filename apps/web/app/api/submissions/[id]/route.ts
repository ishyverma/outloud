import { and, eq, submissions } from '@outloud/db';
import { z } from 'zod';
import { db } from '@/lib/server/db';
import { judgedInDuel, solvedDaily } from '@/lib/server/games';
import { HttpError, route } from '@/lib/server/http';
import { judgeSoon, stuck } from '@/lib/server/judge';
import { currentLearner } from '@/lib/server/learner';
import { recordSolve } from '@/lib/server/progress';

export const maxDuration = 180;

export const GET = route(async (_: Request, ctx: { params: Promise<{ id: string }> }) => {
  const id = z.uuid().safeParse((await ctx.params).id);
  const learnerId = await currentLearner();
  if (!id.success || !learnerId) throw new HttpError(404, 'There is no such submission.');
  const [row] = await db()
    .select()
    .from(submissions)
    .where(and(eq(submissions.id, id.data), eq(submissions.learnerId, learnerId)));
  if (!row) throw new HttpError(404, 'There is no such submission.');
  if (stuck(row)) judgeSoon();
  if (row.status === 'done' && row.verdict) {
    if (row.kind === 'submit' && row.verdict.status === 'accepted') {
      await recordSolve(row);
      await solvedDaily(row.learnerId, row.problemSlug);
    }
    if (row.duelId) await judgedInDuel(row.duelId, row.learnerId, row.verdict, row.kind);
  }
  return Response.json({ status: row.status, verdict: row.verdict });
});
