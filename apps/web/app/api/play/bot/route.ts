import { z } from 'zod';
import { playBot } from '@/lib/server/games';
import { readBody, route } from '@/lib/server/http';
import { ensureLearner } from '@/lib/server/learner';

export const POST = route(async (req: Request) => {
  const { mode } = await readBody(req, z.object({ mode: z.enum(['pattern', 'code']) }));
  return Response.json({ duel: await playBot(await ensureLearner(), mode) });
});
