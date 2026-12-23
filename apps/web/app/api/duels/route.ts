import { z } from 'zod';
import { invite } from '@/lib/server/games';
import { readBody, route } from '@/lib/server/http';
import { ensureLearner } from '@/lib/server/learner';

/** A duel with a friend, started when they open the link. */
export const POST = route(async (req: Request) => {
  const { mode } = await readBody(req, z.object({ mode: z.enum(['pattern', 'code']) }));
  return Response.json({ duel: await invite(await ensureLearner(), mode) }, { status: 201 });
});
