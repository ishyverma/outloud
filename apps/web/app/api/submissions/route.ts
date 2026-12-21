import { and, eq, interviews } from '@outloud/db';
import { COMPANIES, getProblem, LANGUAGES } from '@outloud/problems';
import { z } from 'zod';
import { db } from '@/lib/server/db';
import { HttpError, readBody, route } from '@/lib/server/http';
import { ensureLearner } from '@/lib/server/learner';
import { enqueue } from '@/lib/server/submissions';

const Body = z.object({
  problemSlug: z.string().max(80),
  language: z.enum(LANGUAGES),
  source: z.string().min(1).max(50_000),
  kind: z.enum(['run', 'submit']),
  interviewId: z.uuid().optional(),
});

export const POST = route(async (req: Request) => {
  const body = await readBody(req, Body);
  if (!getProblem(body.problemSlug)) throw new HttpError(404, 'There is no such problem.');
  const learnerId = await ensureLearner();
  if (body.interviewId) {
    const [i] = await db()
      .select()
      .from(interviews)
      .where(and(eq(interviews.id, body.interviewId), eq(interviews.learnerId, learnerId)));
    if (!i) throw new HttpError(404, 'There is no such interview.');
    if (!COMPANIES[i.company].canRun || i.endedAt) {
      throw new HttpError(409, 'Code cannot be run in this interview. Trace it by hand.');
    }
  }
  return Response.json({ id: await enqueue({ ...body, learnerId }) }, { status: 202 });
});
