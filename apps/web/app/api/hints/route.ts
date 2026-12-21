import { hintsOpened } from '@outloud/db';
import { getProblem } from '@outloud/problems';
import { z } from 'zod';
import { db } from '@/lib/server/db';
import { HttpError, readBody, route } from '@/lib/server/http';
import { ensureLearner } from '@/lib/server/learner';

/** Levels 1 to 3 are written hints. Level 4 is the full approach. */
const Body = z.object({ problemSlug: z.string().max(80), level: z.number().int().min(1).max(4) });

export const POST = route(async (req: Request) => {
  const { problemSlug, level } = await readBody(req, Body);
  const p = getProblem(problemSlug);
  if (!p) throw new HttpError(404, 'There is no such problem.');
  const learnerId = await ensureLearner();
  await db().insert(hintsOpened).values({ learnerId, problemSlug, level }).onConflictDoNothing();
  const text =
    level === 4
      ? `${p.approach}\n\n**Time** ${p.complexity.time}. **Space** ${p.complexity.space}.`
      : (p.hints[level - 1] as string);
  return Response.json({ text });
});
