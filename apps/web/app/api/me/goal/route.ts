import { eq, learners } from '@outloud/db';
import { z } from 'zod';
import { db } from '@/lib/server/db';
import { readBody, route } from '@/lib/server/http';
import { ensureLearner } from '@/lib/server/learner';

/** How many days in a row someone is going for. */
export const PUT = route(async (req: Request) => {
  const { goal } = await readBody(req, z.object({ goal: z.number().int().min(2).max(1000) }));
  await db()
    .update(learners)
    .set({ goal })
    .where(eq(learners.id, await ensureLearner()));
  return new Response(null, { status: 204 });
});
